import { login } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const MESSAGES: Record<string, string> = {
  unauthorized: 'Denne adresse har ikke adgang.',
  invalid: 'Forkert adresse eller adgangskode.',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; why?: string }>
}) {
  const { error, why } = await searchParams

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <h1 className="font-serif text-3xl tracking-tight">Buttler</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Til tjeneste. Men kun for én.
          </p>
        </div>

        <form action={login} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Mail</Label>
            <Input id="email" name="email" type="email" autoComplete="username" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Adgangskode</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className="space-y-1">
              <p className="text-sm text-destructive">
                {MESSAGES[error] ?? 'Noget gik galt.'}
              </p>
              {why && (
                <p className="font-mono text-xs text-muted-foreground">{why}</p>
              )}
            </div>
          )}

          <Button type="submit" className="w-full">
            Log ind
          </Button>
        </form>
      </div>
    </main>
  )
}
