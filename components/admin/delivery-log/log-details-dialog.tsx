'use client'

import { useEffect, useRef } from 'react'
import useSWR from 'swr'
import { Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'
import { KIND_LABELS, formatDateTime } from '@/lib/admin/present'

type DeliveryLogDetail = {
  id: string
  user_id: string | null
  kind: string
  transport: string
  to_email: string
  reply_to: string | null
  subject: string
  status: string
  attempts: number
  last_error: string | null
  provider_message_id: string | null
  metadata: Record<string, unknown> | null
  created_at: string
  updated_at: string
  sent_at: string | null
}

type DetailResponse = {
  ok?: boolean
  error?: string
  log?: DeliveryLogDetail
  content?: { html: string | null; text: string; sensitiveTokenOmitted?: boolean }
}

async function fetchDetails(url: string) {
  const response = await fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } })
  const payload = (await response.json().catch(() => null)) as DetailResponse | null
  if (!response.ok || !payload?.ok || !payload.log || !payload.content) {
    throw new Error(payload?.error ?? 'Could not load this delivery log record.')
  }
  return payload
}

export function LogDetailsDialog({ logId, onClose }: { logId: string | null; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { data, error, isLoading } = useSWR<DetailResponse>(
    logId ? `/api/admin/delivery-log/${encodeURIComponent(logId)}` : null,
    fetchDetails,
    { revalidateOnFocus: false, shouldRetryOnError: false },
  )

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (logId && !dialog.open) dialog.showModal()
    if (!logId && dialog.open) dialog.close()
  }, [logId])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delivery-detail-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-3xl overflow-hidden rounded-3xl border border-border bg-card p-0 text-foreground shadow-card backdrop:bg-foreground/45 backdrop:backdrop-blur-[2px]"
    >
      {logId ? (
        <div className="flex max-h-[92dvh] flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-primary">Delivery record</p>
              <h2 id="delivery-detail-title" className="mt-1 break-words text-lg font-extrabold text-foreground">
                {data?.log?.subject ?? (isLoading ? 'Loading full email details…' : 'Full email details')}
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              aria-label="Close delivery details"
              className="size-10 shrink-0 rounded-xl border-border bg-card p-0 text-foreground hover:bg-muted"
            >
              <X className="size-4" aria-hidden />
            </Button>
          </header>

          <div className="overflow-y-auto p-5 sm:p-6">
            {isLoading ? (
              <div role="status" className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden /> Loading complete delivery details…
              </div>
            ) : error ? (
              <FormMessage tone="error">{error instanceof Error ? error.message : 'Could not load delivery details.'}</FormMessage>
            ) : data?.log && data.content ? (
              <div className="flex flex-col gap-5">
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-2xl bg-muted p-4 text-sm sm:grid-cols-[max-content_minmax(0,1fr)_max-content_minmax(0,1fr)]">
                  <dt className="font-bold text-muted-foreground">Type</dt><dd>{KIND_LABELS[data.log.kind] ?? data.log.kind}</dd>
                  <dt className="font-bold text-muted-foreground">Status</dt><dd className="capitalize">{data.log.status}</dd>
                  <dt className="font-bold text-muted-foreground">To</dt><dd className="break-all">{data.log.to_email}</dd>
                  <dt className="font-bold text-muted-foreground">Reply-to</dt><dd className="break-all">{data.log.reply_to ?? '—'}</dd>
                  <dt className="font-bold text-muted-foreground">User ID</dt><dd className="break-all">{data.log.user_id ?? '—'}</dd>
                  <dt className="font-bold text-muted-foreground">Transport</dt><dd className="capitalize">{data.log.transport}</dd>
                  <dt className="font-bold text-muted-foreground">Attempts</dt><dd>{data.log.attempts}</dd>
                  <dt className="font-bold text-muted-foreground">Created</dt><dd>{formatDateTime(data.log.created_at)}</dd>
                  <dt className="font-bold text-muted-foreground">Sent</dt><dd>{data.log.sent_at ? formatDateTime(data.log.sent_at) : 'Not sent'}</dd>
                  <dt className="font-bold text-muted-foreground">Updated</dt><dd>{formatDateTime(data.log.updated_at)}</dd>
                  <dt className="font-bold text-muted-foreground">Provider ID</dt><dd className="break-all">{data.log.provider_message_id ?? '—'}</dd>
                </dl>

                {data.log.last_error ? (
                  <section aria-labelledby="delivery-detail-error">
                    <h3 id="delivery-detail-error" className="text-sm font-extrabold text-destructive">Delivery error</h3>
                    <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-xl bg-destructive/10 p-3 text-xs leading-relaxed text-destructive">{data.log.last_error}</pre>
                  </section>
                ) : null}

                <section aria-labelledby="delivery-detail-content">
                  <h3 id="delivery-detail-content" className="text-sm font-extrabold text-foreground">Email content reconstructed from saved metadata</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">The log stores the original template data, not an HTML snapshot; this preview renders it with the current email template.</p>
                  {data.content.sensitiveTokenOmitted ? (
                    <FormMessage tone="info" className="mt-2">{data.content.text}</FormMessage>
                  ) : (
                    <>
                      {data.content.html ? (
                        <iframe
                          title={`Rendered email content: ${data.log.subject}`}
                          sandbox=""
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          srcDoc={data.content.html}
                          className="mt-2 h-[380px] w-full rounded-2xl border border-border bg-background sm:h-[480px]"
                        />
                      ) : null}
                      <details className="mt-3 rounded-xl border border-border bg-background p-3">
                        <summary className="cursor-pointer text-sm font-bold text-foreground">Plain-text email</summary>
                        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">{data.content.text}</pre>
                      </details>
                    </>
                  )}
                </section>

                <section aria-labelledby="delivery-detail-metadata">
                  <h3 id="delivery-detail-metadata" className="text-sm font-extrabold text-foreground">Saved delivery metadata</h3>
                  <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-muted p-3 text-xs leading-relaxed text-foreground">{JSON.stringify(data.log.metadata ?? {}, null, 2)}</pre>
                </section>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </dialog>
  )
}
