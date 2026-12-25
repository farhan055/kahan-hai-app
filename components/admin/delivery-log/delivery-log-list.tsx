import { useEffect, useRef } from 'react'
import { Eye, Loader2, RefreshCw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { KIND_LABELS, formatDateTime, statusPillClasses } from '@/lib/admin/present'
import type { AdminLogRow } from '@/lib/admin/types'
import { cn } from '@/lib/utils'

const CHECKBOX_CLASSES =
  'size-4 shrink-0 cursor-pointer rounded border-input accent-primary outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50'

type SelectAllCheckboxProps = {
  checked: boolean
  indeterminate: boolean
  disabled: boolean
  label: string
  onChange: (checked: boolean) => void
}

function SelectAllCheckbox({ checked, indeterminate, disabled, label, onChange }: SelectAllCheckboxProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate && !checked
  }, [checked, indeterminate])

  return (
    <input
      ref={inputRef}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      aria-label={label}
      onChange={(event) => onChange(event.target.checked)}
      className={CHECKBOX_CLASSES}
    />
  )
}

function transportLabel(transport: string): string {
  if (transport === 'support') return 'Support account'
  if (transport === 'team') return 'Team account'
  return 'No-reply account'
}

type DeliveryLogListProps = {
  logs: AdminLogRow[]
  selectedIds: ReadonlySet<string>
  selectionMode: 'ids' | 'matching' | null
  pageAllSelected: boolean
  pageSomeSelected: boolean
  disabled: boolean
  retryingId: string | null
  onTogglePage: (checked: boolean) => void
  onToggleRow: (id: string, checked: boolean) => void
  onRetry: (id: string) => void
  onViewDetails: (id: string) => void
  onDelete: (log: AdminLogRow) => void
}

export function DeliveryLogList({
  logs,
  selectedIds,
  selectionMode,
  pageAllSelected,
  pageSomeSelected,
  disabled,
  retryingId,
  onTogglePage,
  onToggleRow,
  onRetry,
  onViewDetails,
  onDelete,
}: DeliveryLogListProps) {
  const isSelected = (log: AdminLogRow) => selectionMode === 'matching' || selectedIds.has(log.id)

  return (
    <>
      <ul className="mt-5 flex flex-col gap-3 xl:hidden">
        {logs.map((log) => {
          const selected = isSelected(log)

          return (
            <li
              key={log.id}
              className={cn(
                'rounded-2xl border border-border bg-background p-4',
                selected && 'border-primary/40 bg-secondary/40',
              )}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selected}
                  disabled={disabled}
                  aria-label={`Select delivery log for ${log.to_email}`}
                  onChange={(event) => onToggleRow(log.id, event.target.checked)}
                  className={cn(CHECKBOX_CLASSES, 'mt-0.5 size-[18px]')}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-foreground">{KIND_LABELS[log.kind] ?? log.kind}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{transportLabel(log.transport)}</p>
                    </div>
                    <span
                      className={cn(
                        'inline-flex shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize',
                        statusPillClasses(log.status),
                      )}
                    >
                      {log.status}
                    </span>
                  </div>

                  <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[13px]">
                    <dt className="font-semibold text-muted-foreground">To</dt>
                    <dd className="break-all font-semibold text-foreground">{log.to_email}</dd>
                    <dt className="font-semibold text-muted-foreground">Subject</dt>
                    <dd className="text-muted-foreground">{log.subject}</dd>
                    <dt className="font-semibold text-muted-foreground">Created</dt>
                    <dd className="text-muted-foreground">{formatDateTime(log.created_at)}</dd>
                    <dt className="font-semibold text-muted-foreground">Attempts</dt>
                    <dd className="tabular-nums text-muted-foreground">{log.attempts}</dd>
                  </dl>

                  {log.last_error ? (
                    <p className="mt-3 break-words rounded-xl bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive">
                      {log.last_error}
                    </p>
                  ) : log.sent_at ? (
                    <p className="mt-3 text-xs text-muted-foreground">Sent {formatDateTime(log.sent_at)}</p>
                  ) : (
                    <p className="mt-3 text-xs text-muted-foreground">Queued</p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                    {log.status === 'failed' ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onRetry(log.id)}
                        disabled={disabled || retryingId !== null}
                        className="h-9 rounded-xl border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted"
                      >
                        {retryingId === log.id ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden />
                        ) : (
                          <RefreshCw className="size-3.5" aria-hidden />
                        )}
                        Retry
                        <span className="sr-only"> email to {log.to_email}</span>
                      </Button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => onViewDetails(log.id)}
                      aria-label={`View complete delivery log for ${log.to_email}`}
                      title="View complete delivery log"
                      className="grid size-9 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                    >
                      <Eye className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(log)}
                      disabled={disabled}
                      aria-label={`Delete delivery log record for ${log.to_email}`}
                      title="Delete this delivery log record"
                      className="grid size-9 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-destructive/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="mt-5 hidden overflow-x-auto xl:block">
        <table className="w-full min-w-[820px] border-collapse text-left text-sm">
          <caption className="sr-only">Email delivery log</caption>
          <thead>
            <tr className="border-b border-border text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">
              <th scope="col" className="w-9 py-2 pr-3">
                <SelectAllCheckbox
                  checked={pageAllSelected}
                  indeterminate={pageSomeSelected}
                  disabled={disabled}
                  label="Select all delivery records on this page"
                  onChange={onTogglePage}
                />
              </th>
              <th scope="col" className="py-2 pr-3 font-extrabold">Type</th>
              <th scope="col" className="py-2 pr-3 font-extrabold">Recipient &amp; subject</th>
              <th scope="col" className="py-2 pr-3 font-extrabold">Status</th>
              <th scope="col" className="py-2 pr-3 font-extrabold">Attempts</th>
              <th scope="col" className="py-2 pr-3 font-extrabold">Created</th>
              <th scope="col" className="py-2 pr-3 font-extrabold">Details</th>
              <th scope="col" className="py-2 font-extrabold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => {
              const selected = isSelected(log)

              return (
                <tr
                  key={log.id}
                  className={cn('border-b border-border/70 align-top last:border-b-0', selected && 'bg-secondary/40')}
                >
                  <td className="py-3 pr-3">
                    <input
                      type="checkbox"
                      checked={selected}
                      disabled={disabled}
                      aria-label={`Select delivery log for ${log.to_email}`}
                      onChange={(event) => onToggleRow(log.id, event.target.checked)}
                      className={cn(CHECKBOX_CLASSES, 'mt-1')}
                    />
                  </td>
                  <td className="whitespace-nowrap py-3 pr-3">
                    <span className="font-bold text-foreground">{KIND_LABELS[log.kind] ?? log.kind}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{transportLabel(log.transport)}</span>
                  </td>
                  <td className="max-w-[230px] py-3 pr-3">
                    <span className="block truncate font-semibold text-foreground">{log.to_email}</span>
                    <span className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{log.subject}</span>
                  </td>
                  <td className="py-3 pr-3">
                    <span
                      className={cn(
                        'inline-flex rounded-full px-2.5 py-1 text-xs font-bold capitalize',
                        statusPillClasses(log.status),
                      )}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-3 pr-3 tabular-nums text-muted-foreground">{log.attempts}</td>
                  <td className="whitespace-nowrap py-3 pr-3 text-xs text-muted-foreground">
                    {formatDateTime(log.created_at)}
                  </td>
                  <td className="min-w-[150px] max-w-[210px] py-3 pr-3">
                    {log.last_error ? (
                      <p className="break-words text-xs leading-relaxed text-destructive">{log.last_error}</p>
                    ) : log.sent_at ? (
                      <p className="text-xs text-muted-foreground">Sent {formatDateTime(log.sent_at)}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">Queued</p>
                    )}
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-1.5">
                      {log.status === 'failed' ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onRetry(log.id)}
                          disabled={disabled || retryingId !== null}
                          className="h-8 rounded-lg border-border bg-card px-3 text-xs font-bold text-foreground hover:bg-muted"
                        >
                          {retryingId === log.id ? (
                            <Loader2 className="size-3.5 animate-spin" aria-hidden />
                          ) : (
                            <RefreshCw className="size-3.5" aria-hidden />
                          )}
                          Retry
                          <span className="sr-only"> email to {log.to_email}</span>
                        </Button>
                      ) : null}

                      <button
                        type="button"
                        onClick={() => onViewDetails(log.id)}
                        aria-label={`View complete delivery log for ${log.to_email}`}
                        title="View complete delivery log"
                        className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                      >
                        <Eye className="size-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(log)}
                        disabled={disabled}
                        aria-label={`Delete delivery log record for ${log.to_email}`}
                        title="Delete this delivery log record"
                        className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-destructive/20 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
