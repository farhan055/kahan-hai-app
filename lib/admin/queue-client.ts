export type QueueBatchResult = {
  sent: number
  failed: number
  remaining: number
  failure: string | null
}

export async function processQueueBatches(initialRemaining: number): Promise<QueueBatchResult> {
  let totalSent = 0
  let totalFailed = 0
  let remaining = initialRemaining
  let failure: string | null = null

  for (let batch = 0; batch < 12 && remaining > 0; batch += 1) {
    const response = await fetch('/api/admin/notifications/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ limit: 10 }),
    })
    const data = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string; processed?: number; sent?: number; failed?: number; remaining?: number }
      | null

    if (!response.ok || !data?.ok) {
      failure = data?.error ?? 'The queue could not be processed.'
      break
    }

    totalSent += data.sent ?? 0
    totalFailed += data.failed ?? 0
    remaining = data.remaining ?? 0

    if ((data.processed ?? 0) === 0) break
  }

  return { sent: totalSent, failed: totalFailed, remaining, failure }
}
