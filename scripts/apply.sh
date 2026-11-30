#!/usr/bin/env bash
#
# Opretter Buttler som Managed Agent. Idempotent: gemte ID'er i .ids
# genbruges, så gentagne kørsler opdaterer frem for at duplikere.
#
# FORBEHOLD: dette script er ikke kørt. Managed Agents er beta, og
# underkommandonavnene herunder er skrevet ud fra dokumentationen, ikke
# ud fra en kørsel. Fejler et kald, så tjek `ant beta:<resource> --help`
# frem for at antage at konceptet er forkert.

set -euo pipefail
cd "$(dirname "$0")/.."

IDS=".ids"
[ -f "$IDS" ] && source "$IDS"

command -v ant >/dev/null || {
  echo "ant CLI mangler. Installer: brew install anthropics/tap/ant"
  exit 1
}

ant auth status >/dev/null 2>&1 || {
  echo "Ingen Anthropic-credentials. Kør: ant auth login"
  exit 1
}

save() { grep -v "^$1=" "$IDS" 2>/dev/null > "$IDS.tmp" || true
         { cat "$IDS.tmp" 2>/dev/null; echo "$1=$2"; } > "$IDS"
         rm -f "$IDS.tmp"; }

# ---------------------------------------------------------------------------
# 1. Sandkassen
# ---------------------------------------------------------------------------
if [ -z "${ENV_ID:-}" ]; then
  echo "→ Opretter environment"
  ENV_ID=$(ant beta:environments create < agents/research.environment.yaml \
    --transform id -r)
  save ENV_ID "$ENV_ID"
fi
echo "  environment: $ENV_ID"

# ---------------------------------------------------------------------------
# 2. Agenten
#
# Systemprompten komponeres af kontrakten (hvem Buttler er, scoring,
# pitch-format) og outputkataloget. Referencedokumenterne hører i
# hukommelsen, ikke her — se agents/buttler.agent.yaml.
# ---------------------------------------------------------------------------
PROMPT=$(mktemp)
trap 'rm -f "$PROMPT"' EXIT
cat agents/system-prompt.md > "$PROMPT"
printf '\n\n---\n\n' >> "$PROMPT"
cat agents/outputs.md >> "$PROMPT"

if [ -z "${AGENT_ID:-}" ]; then
  echo "→ Opretter agent"
  AGENT_ID=$(ant beta:agents create < agents/buttler.agent.yaml \
    --system "@$PROMPT" --transform id -r)
  save AGENT_ID "$AGENT_ID"
else
  echo "→ Opdaterer agent (ny version)"
  ant beta:agents update --agent-id "$AGENT_ID" \
    < agents/buttler.agent.yaml --system "@$PROMPT" >/dev/null
fi
echo "  agent: $AGENT_ID"

# ---------------------------------------------------------------------------
# 3. Hukommelsen
#
# Seedes med referencedokumenterne. Buttler overskriver dem selv, når den
# finder bedre tal — derfor memory store og ikke en skill.
# ---------------------------------------------------------------------------
if [ -z "${STORE_ID:-}" ]; then
  echo "→ Opretter memory store"
  STORE_ID=$(ant beta:memory-stores create \
    --name "Buttler" \
    --description "Buttlers hukommelse: referencedokumenter, Champs smagsprofil, afviste fund og hvad hver kilde sidst leverede." \
    --transform id -r)
  save STORE_ID "$STORE_ID"

  echo "→ Seeder referencedokumenter"
  for pair in \
    "reference/datakilder.md:agents/datakilder.md" \
    "reference/aarskalender.md:agents/aarskalender.md" \
    "reference/husstande.md:agents/husstande.md"
  do
    ant beta:memory-stores:memories create \
      --memory-store-id "$STORE_ID" \
      --path "${pair%%:*}" \
      --content "@${pair##*:}" >/dev/null
    echo "  ${pair%%:*}"
  done

  # Tomme stubbe, så Buttler har noget at skrive i frem for at skulle
  # gætte strukturen selv. Watermarks og hitrate hører i Supabase, ikke her —
  # det er tal Champ skal kunne se på Kilder-fanen.
  for p in champ/smagsprofil.md champ/afvist.md; do
    ant beta:memory-stores:memories create \
      --memory-store-id "$STORE_ID" --path "$p" \
      --content "# ${p}

Tom. Udfyld ved første kørsel." >/dev/null
    echo "  $p"
  done
fi
echo "  memory store: $STORE_ID"

# ---------------------------------------------------------------------------
# 4. Supabase-nøglen
#
# Lægges i en vault som environment_variable. Sandkassen ser en pladsholder;
# den rigtige nøgle substitueres ved udgang og kan ikke læses af kode i
# sandkassen — heller ikke kode Buttler selv skriver.
# ---------------------------------------------------------------------------
if [ -z "${VAULT_ID:-}" ]; then
  echo "→ Opretter vault"
  VAULT_ID=$(ant beta:vaults create --name "Buttler" --transform id -r)
  save VAULT_ID "$VAULT_ID"

  SUPA_HOST=$(grep '^NEXT_PUBLIC_SUPABASE_URL=' .env.local | cut -d= -f2- \
    | sed -E 's#^https?://##; s#/.*##')
  [ -n "$SUPA_HOST" ] || { echo "Kunne ikke læse Supabase-host fra .env.local"; exit 1; }

  printf 'Supabase service-role-nøgle (skjult): '
  stty -echo; read -r SUPA_KEY; stty echo; printf '\n'
  [ -n "$SUPA_KEY" ] || { echo "Tom nøgle, afbryder."; exit 1; }

  ant beta:vaults:credentials create --vault-id "$VAULT_ID" \
    --display-name "Supabase service role" \
    --auth "{type: environment_variable, secret_name: SUPABASE_SERVICE_KEY,
             secret_value: \"$SUPA_KEY\",
             networking: {type: limited, allowed_hosts: [\"$SUPA_HOST\"]},
             injection_location: {header: true}}" >/dev/null
  unset SUPA_KEY
  echo "  nøgle bundet til $SUPA_HOST, kun i headers"
fi
echo "  vault: $VAULT_ID"

# ---------------------------------------------------------------------------
# 5. Den daglige kørsel
# ---------------------------------------------------------------------------
if [ -z "${DEPLOY_ID:-}" ]; then
  echo "→ Opretter scheduled deployment"
  DEPLOY_ID=$(AGENT_ID="$AGENT_ID" ENV_ID="$ENV_ID" STORE_ID="$STORE_ID" \
    VAULT_ID="$VAULT_ID" envsubst < agents/buttler.deployment.yaml \
    | ant beta:deployments create --transform id -r)
  save DEPLOY_ID "$DEPLOY_ID"
fi
echo "  deployment: $DEPLOY_ID"

echo
echo "Buttler er oprettet. Test den nu uden at vente til kl. 06:"
echo "  ant beta:deployments run --deployment-id $DEPLOY_ID"
echo
echo "Følg kørslen:"
echo "  ant beta:deployment-runs list --deployment-id $DEPLOY_ID --transform '{created_at,session_id}'"
