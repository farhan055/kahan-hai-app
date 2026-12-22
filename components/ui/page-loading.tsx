export function PageLoading({ label = 'Loading your cheezein…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <span className="sr-only">{label}</span>
      <div className="h-8 w-56 animate-pulse rounded-xl bg-muted" />
      <div className="h-12 w-full animate-pulse rounded-2xl bg-muted" />
      <div className="grid gap-3 sm:grid-cols-2">
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="h-24 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    </div>
  )
}
