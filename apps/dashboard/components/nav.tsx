'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Database, LayoutDashboard, Radio, Sprout } from 'lucide-react'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/overblik', label: 'Overblik', icon: LayoutDashboard },
  { href: '/fodre', label: 'Fodre Buttler', icon: Sprout },
  { href: '/kilder', label: 'Kilder', icon: Database },
  { href: '/buttler', label: 'Buttler', icon: Radio },
] as const

export function Nav() {
  const pathname = usePathname()

  return (
    <nav className="space-y-1">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors',
              active
                ? 'bg-secondary font-medium text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            )}
          >
            <Icon className="size-4 shrink-0" />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
