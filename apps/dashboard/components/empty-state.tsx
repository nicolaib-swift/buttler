export function EmptyState({
  title,
  body,
  children,
}: {
  title: string
  body: string
  children?: React.ReactNode
}) {
  return (
    <div className="rounded-lg border border-dashed px-6 py-12 text-center">
      <p className="font-serif text-lg">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {body}
      </p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  )
}
