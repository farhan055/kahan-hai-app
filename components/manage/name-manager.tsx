'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { Loader2, Plus, Trash2, type LucideIcon } from 'lucide-react'
import type { NamedResult } from '@/components/providers/app-data-provider'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

export type ManagedEntry = {
  id: string
  name: string
  icon: LucideIcon
  count: number
  detail: string
}

type NameManagerProps = {
  title: string
  description: string
  addLabel: string
  placeholder: string
  maxLength: number
  entries: ManagedEntry[]
  emptyText: string
  addControls?: ReactNode
  onAdd: (name: string) => Promise<NamedResult>
  onDelete: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>
  deleteTitle: (entry: ManagedEntry) => string
  deleteDescription: (entry: ManagedEntry) => string
}

export function NameManager({
  title,
  description,
  addLabel,
  placeholder,
  maxLength,
  entries,
  emptyText,
  addControls,
  onAdd,
  onDelete,
  deleteTitle,
  deleteDescription,
}: NameManagerProps) {
  const [name, setName] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [target, setTarget] = useState<ManagedEntry | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const value = name.trim()
    if (!value) {
      setError('Type a name first.')
      setNotice(null)
      return
    }

    setPending(true)
    setError(null)
    setNotice(null)
    const result = await onAdd(value)
    setPending(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    setName('')
    setNotice(result.existed ? `"${value}" already exists — nothing new was added.` : `Added "${value}".`)
  }

  async function handleDelete() {
    if (!target || deleting) return
    setDeleting(true)
    setDeleteError(null)
    const result = await onDelete(target.id)
    setDeleting(false)

    if (!result.ok) {
      setDeleteError(result.error)
      setTarget(null)
      return
    }
    setNotice(`Deleted "${target.name}".`)
    setTarget(null)
  }

  return (
    <section aria-labelledby={`manager-${title.replace(/\s+/g, '-').toLowerCase()}`} className="flex flex-col gap-4">
      <div>
        <h2
          id={`manager-${title.replace(/\s+/g, '-').toLowerCase()}`}
          className="text-lg font-extrabold tracking-tight text-foreground sm:text-xl"
        >
          {title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>

      <form onSubmit={handleAdd} noValidate className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5">
        {addControls}
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex-1">
            <label htmlFor={`add-${title.replace(/\s+/g, '-').toLowerCase()}`} className="sr-only">
              {addLabel}
            </label>
            <Input
              id={`add-${title.replace(/\s+/g, '-').toLowerCase()}`}
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                if (error) setError(null)
              }}
              maxLength={maxLength}
              placeholder={placeholder}
              autoComplete="off"
              aria-invalid={Boolean(error)}
            />
          </div>
          <Button
            type="submit"
            disabled={pending || !name.trim()}
            className="h-12 shrink-0 rounded-2xl px-5 text-[15px] font-bold"
          >
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
            {pending ? 'Adding…' : addLabel}
          </Button>
        </div>
        {error ? <FormMessage tone="error">{error}</FormMessage> : null}
        {deleteError ? <FormMessage tone="error">{deleteError}</FormMessage> : null}
        <p role="status" aria-live="polite" className="min-h-0 text-[13px] leading-relaxed text-primary">
          {notice}
        </p>
      </form>

      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-muted/60 px-4 py-6 text-center text-sm text-muted-foreground">
          {emptyText}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {entries.map((entry) => {
            const Icon = entry.icon
            return (
              <li key={entry.id}>
                <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold text-foreground">{entry.name}</p>
                    <p className="truncate text-sm text-muted-foreground">{entry.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null)
                      setTarget(entry)
                    }}
                    aria-label={`Delete ${entry.name}`}
                    className="grid size-10 shrink-0 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title={target ? deleteTitle(target) : ''}
        description={target ? deleteDescription(target) : ''}
        confirmLabel={target ? `Delete ${target.name}` : 'Delete'}
        pending={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setTarget(null)}
      />
    </section>
  )
}
