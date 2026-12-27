'use client'

import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import useSWR from 'swr'
import { AdminDetailDialog } from '@/components/admin/admin-detail-dialog'
import { FormMessage } from '@/components/ui/field'
import { KIND_LABELS, formatDateTime, statusPillClasses } from '@/lib/admin/present'
import type { AdminLogDetail } from '@/lib/admin/types'
import { cn } from '@/lib/utils'

async function fetchLogDetail(url: string): Promise<AdminLogDetail> {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; detail?: AdminLogDetail; error?: string }
    | null
  if (!response.ok || !payload?.ok || !payload.detail) {
    throw new Error(payload?.error ?? 'Could not load this delivery log record.')
  }
  return payload.detail
}

function transportLabel(transport: string): string {
  if (transport === 'support') return 'Support account'
  if (transport === 'team') return 'Team account'
  return 'No-reply account'
}

function DetailsList({ rows }: { rows: Array<{ label: string; value: ReactNode }> }) {
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label} className="min-w-0 rounded-2xl bg-muted/60 px-3.5 py-2.5">
          <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted-foreground">{row.label}</dt>
          <dd className="mt-1 break-words text-sm leading-relaxed text-foreground">{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}

const NO_STORED_TOKEN_KINDS = new Set(['password_reset', 'email_verification'])

type LogDetailDialogProps = {
  logId: string | null
  onClose: () => void
}

export function LogDetailDialog({ logId, onClose }: LogDetailDialogProps) {
  const { data, error, isLoading } = useSWR(logId ? `/api/admin/delivery-log/${logId}` : null, fetchLogDetail, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  })

  const detail = logId ? data : undefined
  const metadataEntries = detail?.metadata ? Object.entries(detail.metadata) : []

  return (
    <AdminDetailDialog
      open={Boolean(logId)}
      title={detail ? `${KIND_LABELS[detail.kind] ?? detail.kind} · delivery details` : 'Delivery log details'}
      description={
        detail ? (
          <span className="break-all">
            To <span className="font-bold text-foreground">{detail.to_email}</span> · {formatDateTime(detail.created_at)}
          </span>
        ) : null
      }
      onClose={onClose}
      widthClassName="max-w-3xl"
    >
      {isLoading && !detail ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading complete log details…
        </p>
      ) : error && !detail ? (
        <FormMessage tone="error">
          {error instanceof Error ? error.message : 'Could not load this delivery log record.'}
        </FormMessage>
      ) : detail ? (
        <div className="flex flex-col gap-5">
          <DetailsList
            rows={[
              {
                label: 'Status',
                value: (
                  <span
                    className={cn(
                      'inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold capitalize',
                      statusPillClasses(detail.status),
                    )}
                  >
                    {detail.status}
                  </span>
                ),
              },
              { label: 'Email type', value: KIND_LABELS[detail.kind] ?? detail.kind },
              { label: 'Sender account', value: transportLabel(detail.transport) },
              { label: 'Recipient', value: <span className="break-all">{detail.to_email}</span> },
              { label: 'Reply to', value: detail.reply_to ? <span className="break-all">{detail.reply_to}</span> : '—' },
              { label: 'Attempts', value: <span className="tabular-nums">{detail.attempts}</span> },
              { label: 'Created', value: formatDateTime(detail.created_at) },
              { label: 'Updated', value: formatDateTime(detail.updated_at) },
              { label: 'Sent', value: detail.sent_at ? formatDateTime(detail.sent_at) : 'Not sent yet' },
              {
                label: 'Provider message ID',
                value: detail.provider_message_id ? (
                  <span className="break-all font-mono text-xs">{detail.provider_message_id}</span>
                ) : (
                  '—'
                ),
              },
              {
                label: 'User ID',
                value: detail.user_id ? <span className="break-all font-mono text-xs">{detail.user_id}</span> : '—',
              },
              {
                label: 'Delivery ID',
                value: <span className="break-all font-mono text-xs">{detail.id}</span>,
              },
            ]}
          />

          <div>
            <h3 className="text-sm font-extrabold text-foreground">Subject</h3>
            <p className="mt-1 break-words rounded-2xl bg-muted/60 px-3.5 py-2.5 text-sm leading-relaxed text-foreground">
              {detail.subject}
            </p>
          </div>

          {detail.dedupe_key ? (
            <div>
              <h3 className="text-sm font-extrabold text-foreground">Dedupe key</h3>
              <p className="mt-1 break-all rounded-2xl bg-muted/60 px-3.5 py-2.5 font-mono text-xs text-muted-foreground">
                {detail.dedupe_key}
              </p>
            </div>
          ) : null}

          {detail.last_error ? (
            <div>
              <h3 className="text-sm font-extrabold text-foreground">Last error</h3>
              <p className="mt-1 break-words rounded-2xl bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed text-destructive">
                {detail.last_error}
              </p>
            </div>
          ) : null}

          <div>
            <h3 className="text-sm font-extrabold text-foreground">Stored metadata</h3>
            {metadataEntries.length === 0 ? (
              <p className="mt-1 rounded-2xl bg-muted/60 px-3.5 py-2.5 text-sm text-muted-foreground">
                No metadata was stored for this email.
              </p>
            ) : (
              <dl className="mt-1 flex flex-col gap-2">
                {metadataEntries.map(([key, value]) => (
                  <div key={key} className="rounded-2xl bg-muted/60 px-3.5 py-2.5">
                    <dt className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                      {key}
                    </dt>
                    <dd className="mt-1 break-words whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
                        ? String(value)
                        : JSON.stringify(value, null, 2)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-foreground">Email content</h3>
            {NO_STORED_TOKEN_KINDS.has(detail.kind) ? (
              <p className="mt-1 rounded-2xl bg-muted/60 px-3.5 py-2.5 text-[13px] leading-relaxed text-muted-foreground">
                Security links and verification tokens are never stored in the delivery log, so the exact token sent to
                the user is not shown here. The template below reflects everything else that was emailed.
              </p>
            ) : null}
            <iframe
              title={`Email content: ${detail.subject}`}
              srcDoc={detail.html}
              sandbox=""
              className="mt-2 h-[360px] w-full rounded-2xl border border-border bg-muted"
            />
          </div>
        </div>
      ) : null}
    </AdminDetailDialog>
  )
}
