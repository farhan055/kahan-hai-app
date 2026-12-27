'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  BellRing,
  Boxes,
  CircleCheck,
  Clock3,
  Eye,
  LayoutDashboard,
  MailCheck,
  MessageSquare,
  ScrollText,
  Users,
} from 'lucide-react'
import { AdminInsightDialog, type InsightTarget } from '@/components/admin/admin-insight-dialog'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { LogDetailDialog } from '@/components/admin/log-detail-dialog'
import { buttonVariants } from '@/components/ui/button'
import { DOC_TYPE_LABELS, KIND_LABELS, formatDate, formatDateTime, statusPillClasses } from '@/lib/admin/present'
import type { AdminLogRow, AdminStats, AdminSupportRow, AdminVersionRow } from '@/lib/admin/types'
import { cn } from '@/lib/utils'

type AdminOverviewProps = {
  adminEmail: string
  stats: AdminStats & { users: number; items: number; support: number }
  versions: AdminVersionRow[]
  logs: AdminLogRow[]
  supportMessages: AdminSupportRow[]
}

type StatCard = {
  label: string
  value: number
  note: string
  icon: typeof Users
  tone?: 'default' | 'warning' | 'success'
  insight: InsightTarget
}

export function AdminOverview({ adminEmail, stats, versions, logs, supportMessages }: AdminOverviewProps) {
  const [insight, setInsight] = useState<InsightTarget | null>(null)
  const [viewLogId, setViewLogId] = useState<string | null>(null)

  const cards: StatCard[] = [
    {
      label: 'Registered users',
      value: stats.users,
      note: 'Accounts with a profile',
      icon: Users,
      insight: { kind: 'users' },
    },
    {
      label: 'Items saved',
      value: stats.items,
      note: 'Across every room',
      icon: Boxes,
      insight: { kind: 'items' },
    },
    {
      label: 'Emails sent',
      value: stats.sent,
      note: 'Delivered from all sender accounts',
      icon: MailCheck,
      tone: 'success',
      insight: { kind: 'emails', status: 'sent' },
    },
    {
      label: 'Pending queue',
      value: stats.pending,
      note: stats.pending > 0 ? 'Waiting to be sent' : 'Queue is clear',
      icon: Clock3,
      insight: { kind: 'emails', status: 'pending' },
    },
    {
      label: 'Failed deliveries',
      value: stats.failed,
      note: stats.failed > 0 ? 'Open the log to retry' : 'No failures',
      icon: AlertTriangle,
      tone: stats.failed > 0 ? 'warning' : 'default',
      insight: { kind: 'emails', status: 'failed' },
    },
    {
      label: 'Support messages',
      value: stats.support,
      note: 'Sent from the contact form',
      icon: MessageSquare,
      insight: { kind: 'support' },
    },
  ]

  return (
    <div className="fade-up flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="Overview"
        icon={<LayoutDashboard className="size-3.5" aria-hidden />}
        title="Control room"
        description={
          <>
            Welcome back, <span className="font-bold text-foreground">{adminEmail}</span>. Here is what is happening
            across Kahan Hai? right now. Use the eye icon on any card to see the full details behind it.
          </>
        }
        actions={
          <>
            <Link href="/admin/notifications" className={cn(buttonVariants(), 'h-11 rounded-xl px-4 font-bold')}>
              <BellRing className="size-4" aria-hidden />
              New update
            </Link>
            <Link
              href="/admin/delivery-log"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-11 rounded-xl border-border bg-card px-4 font-bold text-foreground hover:bg-muted',
              )}
            >
              <ScrollText className="size-4" aria-hidden />
              Delivery log
            </Link>
          </>
        }
      />

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="flex flex-col rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase leading-tight tracking-[0.1em] text-muted-foreground">
                  {card.label}
                </p>
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-xl',
                    card.tone === 'warning'
                      ? 'bg-destructive/10 text-destructive'
                      : card.tone === 'success'
                        ? 'bg-secondary text-primary'
                        : 'bg-muted text-muted-foreground',
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                </span>
              </div>
              <p
                className={cn(
                  'mt-2 text-2xl font-extrabold tabular-nums tracking-tight sm:text-3xl',
                  card.tone === 'warning' ? 'text-destructive' : 'text-foreground',
                )}
              >
                {card.value.toLocaleString('en-GB')}
              </p>
              <div className="mt-1 flex items-end justify-between gap-2">
                <p className="text-[13px] leading-snug text-muted-foreground">{card.note}</p>
                <button
                  type="button"
                  onClick={() => setInsight(card.insight)}
                  aria-label={`View ${card.label.toLowerCase()} details`}
                  title={`View ${card.label.toLowerCase()} details`}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-primary transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                >
                  <Eye className="size-4" aria-hidden />
                </button>
              </div>
            </div>
          )
        })}
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section aria-labelledby="overview-activity" className="rounded-3xl border border-border bg-card shadow-card">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
            <div>
              <h2 id="overview-activity" className="text-lg font-extrabold tracking-tight text-foreground">
                Recent email activity
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                The latest sends, queue items and failures. Tap the eye to read a full log.
              </p>
            </div>
            <Link
              href="/admin/delivery-log"
              className="shrink-0 rounded-lg px-2 py-1 text-sm font-bold text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          {logs.length === 0 ? (
            <p className="m-5 rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-8 text-center text-sm text-muted-foreground sm:m-6">
              No emails have been logged yet. Publish an update or send a test email to get started.
            </p>
          ) : (
            <ul className="divide-y divide-border/70">
              {logs.map((log) => (
                <li key={log.id} className="flex items-start justify-between gap-3 px-5 py-3.5 sm:px-6">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">
                      {KIND_LABELS[log.kind] ?? log.kind}
                    </p>
                    <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{log.to_email}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize',
                          statusPillClasses(log.status),
                        )}
                      >
                        {log.status}
                      </span>
                      <span className="whitespace-nowrap text-[11px] text-muted-foreground">
                        {formatDateTime(log.sent_at ?? log.created_at)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewLogId(log.id)}
                      aria-label={`View complete delivery details for ${log.to_email}`}
                      title="View complete log content"
                      className="grid size-8 shrink-0 place-items-center rounded-lg text-primary transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                    >
                      <Eye className="size-4" aria-hidden />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="overview-versions" className="rounded-3xl border border-border bg-card shadow-card">
          <div className="border-b border-border px-5 py-4 sm:px-6">
            <h2 id="overview-versions" className="text-lg font-extrabold tracking-tight text-foreground">
              Recently published
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Policy versions and announcements sent to users.</p>
          </div>

          {versions.length === 0 ? (
            <p className="m-5 rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-8 text-center text-sm text-muted-foreground sm:m-6">
              Nothing published yet. Use Email notifications to send your first update.
            </p>
          ) : (
            <ul className="flex flex-col gap-3 p-5 sm:p-6">
              {versions.map((item) => (
                <li key={item.id} className="flex items-start gap-3 rounded-2xl bg-muted/60 px-3.5 py-3">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-soft">
                    <CircleCheck className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground">
                      {DOC_TYPE_LABELS[item.document_type] ?? item.document_type}{' '}
                      <span className="font-semibold text-muted-foreground">v{item.version}</span>
                      {item.change_level === 'material' ? (
                        <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-deep">
                          Material
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted-foreground">{item.title}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Effective {formatDate(item.effective_date)} · published {formatDateTime(item.published_at)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="overview-support" className="rounded-3xl border border-border bg-card shadow-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <h2 id="overview-support" className="text-lg font-extrabold tracking-tight text-foreground">
              Latest support messages
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              The newest notes from the contact form on the public site.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInsight({ kind: 'support' })}
            aria-label="View all support messages"
            title="View all support messages"
            className="grid size-9 shrink-0 place-items-center rounded-xl text-primary transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
          >
            <Eye className="size-4" aria-hidden />
          </button>
        </div>

        {supportMessages.length === 0 ? (
          <p className="m-5 rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-8 text-center text-sm text-muted-foreground sm:m-6">
            No support messages yet.
          </p>
        ) : (
          <ul className="divide-y divide-border/70">
            {supportMessages.map((message) => (
              <li key={message.id} className="flex flex-col gap-1.5 px-5 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-6">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">{message.subject}</p>
                  <p className="mt-0.5 break-words text-[13px] text-muted-foreground">
                    {message.name} · {message.email}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-bold capitalize text-muted-foreground">
                    {message.category}
                  </span>
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-bold capitalize text-primary-deep">
                    {message.status}
                  </span>
                  <span className="whitespace-nowrap text-[11px] text-muted-foreground">
                    {formatDateTime(message.created_at)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AdminInsightDialog target={insight} onClose={() => setInsight(null)} />
      <LogDetailDialog logId={viewLogId} onClose={() => setViewLogId(null)} />
    </div>
  )
}
