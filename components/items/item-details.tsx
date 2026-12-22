'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Footprints,
  Heart,
  MapPin,
  PackageSearch,
  Pencil,
  Tag,
  Trash2,
  UserRound,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import { ItemImage } from '@/components/items/item-image'
import { useAppData } from '@/components/providers/app-data-provider'
import { Button, buttonVariants } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { FormMessage } from '@/components/ui/field'
import { PageLoading } from '@/components/ui/page-loading'
import { formatDate } from '@/lib/items'
import { cn } from '@/lib/utils'

function InfoRow({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 break-words text-[15px] font-bold text-foreground">{value}</dd>
      </div>
    </div>
  )
}

export function ItemDetails({ id }: { id: string }) {
  const router = useRouter()
  const { status, items, categories, rooms, locations, mode, preferences, toggleFavourite, deleteItem } = useAppData()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (status === 'loading') return <PageLoading label="Loading item…" />

  const item = items.find((entry) => entry.id === id)
  if (!item) {
    return (
      <EmptyState
        icon={PackageSearch}
        title="Item not found"
        description="This item may have been deleted, or it was saved under a different account."
        action={
          <Link href="/home" className={cn(buttonVariants(), 'h-11 rounded-xl px-5 text-[15px] font-bold')}>
            Back to Home
          </Link>
        }
      />
    )
  }

  const category = item.categoryId ? categories.find((entry) => entry.id === item.categoryId) : undefined
  const room = item.roomId ? rooms.find((entry) => entry.id === item.roomId) : undefined
  const location = item.locationId ? locations.find((entry) => entry.id === item.locationId) : undefined

  async function handleDelete() {
    if (!item || pending) return
    setPending(true)
    setError(null)
    const result = await deleteItem(item.id)
    if (!result.ok) {
      setError(result.error)
      setPending(false)
      setConfirmOpen(false)
      return
    }
    router.replace('/home')
  }

  function requestDelete() {
    setError(null)
    if (preferences.confirmDelete) {
      setConfirmOpen(true)
      return
    }
    void handleDelete()
  }

  return (
    <article className="fade-up mx-auto flex w-full max-w-3xl flex-col gap-5">
      <Link
        href="/home"
        className="inline-flex w-fit items-center gap-1.5 rounded-lg text-sm font-bold text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to Home
      </Link>

      <ItemImage
        item={item}
        className="aspect-[16/10] w-full rounded-3xl border border-border shadow-soft"
        iconClassName="size-10"
      />

      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-foreground text-balance sm:text-3xl">
            {item.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Added {formatDate(item.createdAt)}</p>
        </div>

        <button
          type="button"
          onClick={() => void toggleFavourite(item.id)}
          aria-pressed={item.isFavourite}
          aria-label={item.isFavourite ? 'Remove from favourites' : 'Add to favourites'}
          className="grid size-12 shrink-0 place-items-center rounded-2xl border border-border bg-card text-muted-foreground shadow-soft transition-colors hover:bg-secondary hover:text-primary"
        >
          <Heart className={cn('size-6', item.isFavourite && 'fill-primary text-primary')} aria-hidden />
        </button>
      </header>

      {error ? <FormMessage tone="error">{error}</FormMessage> : null}

      <dl className="grid gap-3 sm:grid-cols-2">
        <InfoRow icon={Tag} label="Category" value={category?.name ?? 'Not set'} />
        <InfoRow icon={Warehouse} label="Room" value={room?.name ?? 'Not set'} />
        <InfoRow icon={MapPin} label="Location" value={location?.name ?? 'Not set'} />
        <InfoRow icon={Footprints} label="Exact spot" value={item.exactLocation || 'Not set'} />
      </dl>

      {item.notes ? (
        <section aria-labelledby="item-notes-title" className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
          <h2 id="item-notes-title" className="text-sm font-bold text-foreground">
            Notes
          </h2>
          <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-relaxed text-muted-foreground">
            {item.notes}
          </p>
        </section>
      ) : null}

      {mode === 'guest' ? (
        <div className="flex items-start gap-3 rounded-2xl bg-secondary p-4 text-sm leading-relaxed text-foreground/85">
          <UserRound className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <p>
            Saved on this device only.{' '}
            <Link href="/auth/sign-up" className="font-bold text-primary hover:underline">
              Create an account
            </Link>{' '}
            to back your items up to the cloud.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Link
          href={`/items/${item.id}/edit`}
          className={cn(buttonVariants(), 'h-12 flex-1 rounded-xl text-[15px] font-bold')}
        >
          <Pencil className="size-4" aria-hidden />
          Edit item
        </Link>
        <Button
          type="button"
          variant="destructive"
          onClick={requestDelete}
          disabled={pending}
          className="h-12 flex-1 rounded-xl text-[15px] font-bold"
        >
          <Trash2 className="size-4" aria-hidden />
          {pending ? 'Deleting…' : 'Delete item'}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={`Delete "${item.name}"?`}
        description={
          mode === 'guest'
            ? 'This removes the item and its photo from this device. This cannot be undone.'
            : 'This removes the item and its photo from your account. This cannot be undone.'
        }
        confirmLabel="Delete item"
        pending={pending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmOpen(false)}
      />
    </article>
  )
}
