import { format } from 'date-fns'
import { da } from 'date-fns/locale'
import { LogOut } from 'lucide-react'
import { logout } from '@/app/login/actions'
import { Nav } from '@/components/nav'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const today = format(new Date(), "EEEE d. MMMM", { locale: da })

  return (
    <TooltipProvider>
      <div className="flex min-h-screen">
        <aside className="flex w-60 shrink-0 flex-col border-r px-4 py-6">
          <div className="px-3">
            <h1 className="font-serif text-2xl tracking-tight">Buttler</h1>
            <p className="mt-0.5 text-xs capitalize text-muted-foreground">{today}</p>
          </div>

          <div className="mt-8 flex-1">
            <Nav />
          </div>

          <form action={logout}>
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              className="w-full justify-start text-muted-foreground"
            >
              <LogOut className="size-4" />
              Log ud
            </Button>
          </form>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <Toaster />
    </TooltipProvider>
  )
}
