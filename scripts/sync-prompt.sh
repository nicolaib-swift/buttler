#!/usr/bin/env bash
#
# Synkroniserer Buttlers instruks fra git til Anthropic.
#
# Alt andet — environment, memory store, vault, deployment — oprettes i
# Console. Det sker én gang, brugerfladen er bedre til det, og et script
# til en engangsopgave er overbygning.
#
# Instruksen er den eneste del der ændrer sig ofte, og den eneste del der
# skal kunne diffes og rulles tilbage. Derfor lever den i git, og derfor
# findes dette script.
#
#   ./scripts/sync-prompt.sh <agent-id>
#
# Hver kørsel laver en ny agent-version hos Anthropic. Vil du tilbage,
# peger du deployment'et på den gamle version i Console.

set -euo pipefail
cd "$(dirname "$0")/.."

AGENT_ID="${1:-${BUTTLER_AGENT_ID:-}}"
[ -n "$AGENT_ID" ] || {
  echo "Brug: $0 <agent-id>    (eller sæt BUTTLER_AGENT_ID i .env.local)"
  exit 1
}

PROMPT=$(mktemp)
trap 'rm -f "$PROMPT"' EXIT

cat agents/system-prompt.md > "$PROMPT"
printf '\n\n---\n\n' >> "$PROMPT"
cat agents/outputs.md >> "$PROMPT"

VERSION=$(ant beta:agents update --agent-id "$AGENT_ID" \
  --system "@$PROMPT" --transform version -r)

echo "Instruks synkroniseret. Agent $AGENT_ID er nu version $VERSION."
echo "Commit'et bag denne version: $(git rev-parse --short HEAD)"
