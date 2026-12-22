'use client'

import { useRef, useState, type ChangeEvent } from 'react'
import { DatabaseBackup, Download, FileUp, ImageIcon, Loader2, TriangleAlert } from 'lucide-react'
import { useAppData } from '@/components/providers/app-data-provider'
import { SettingsCard } from '@/components/settings/settings-card'
import { Button } from '@/components/ui/button'
import { FormMessage } from '@/components/ui/field'
import { BackupError, parseBackupFile } from '@/lib/backup'
import { formatDate } from '@/lib/items'
import type { BackupFile } from '@/lib/types'

type Preview = {
  backup: BackupFile
  text: string
  fileName: string
}

export function BackupSection() {
  const { exportBackup, restoreBackup, mode } = useAppData()

  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [exportDone, setExportDone] = useState<string | null>(null)

  const [preview, setPreview] = useState<Preview | null>(null)
  const [restoring, setRestoring] = useState(false)
  const [restoreError, setRestoreError] = useState<string | null>(null)
  const [restoreResult, setRestoreResult] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleExport() {
    if (exporting) return
    setExporting(true)
    setExportError(null)
    setExportDone(null)

    const result = await exportBackup()
    if (!result.ok) {
      setExportError(result.error)
      setExporting(false)
      return
    }

    const blob = new Blob([JSON.stringify(result.backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = result.filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)

    const withPhotos = result.backup.items.filter((item) => item.image).length
    setExportDone(
      `Backup downloaded with ${result.backup.items.length} ${
        result.backup.items.length === 1 ? 'item' : 'items'
      }${withPhotos > 0 ? ` and ${withPhotos} ${withPhotos === 1 ? 'photo' : 'photos'}` : ''}.`,
    )
    setExporting(false)
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setRestoreError(null)
    setRestoreResult(null)
    setPreview(null)

    if (file.size > 25 * 1024 * 1024) {
      setRestoreError('That file is too large to be a Kahan Hai? backup.')
      return
    }

    try {
      const text = await file.text()
      const backup = parseBackupFile(text)
      setPreview({ backup, text, fileName: file.name })
    } catch (error) {
      setRestoreError(error instanceof BackupError ? error.message : 'That file could not be read as a backup.')
    }
  }

  async function handleRestore() {
    if (!preview || restoring) return
    setRestoring(true)
    setRestoreError(null)

    const result = await restoreBackup(preview.text)
    setRestoring(false)

    if (!result.ok) {
      setRestoreError(result.error)
      return
    }

    const parts = [`Restored ${result.imported} ${result.imported === 1 ? 'item' : 'items'}`]
    if (result.skipped > 0) parts.push(`skipped ${result.skipped} duplicate${result.skipped === 1 ? '' : 's'}`)
    const addedBits: string[] = []
    if (result.categoriesAdded > 0) addedBits.push(`${result.categoriesAdded} categories`)
    if (result.roomsAdded > 0) addedBits.push(`${result.roomsAdded} rooms`)
    if (result.locationsAdded > 0) addedBits.push(`${result.locationsAdded} locations`)
    const addedText = addedBits.length > 0 ? ` Added ${addedBits.join(', ')}.` : ''

    setRestoreResult(`${parts.join(', ')}.${addedText}`)
    setPreview(null)
  }

  const previewPhotos = preview ? preview.backup.items.filter((item) => item.image).length : 0

  return (
    <SettingsCard
      id="backup"
      icon={DatabaseBackup}
      title="Backup & restore"
      description="Keep a copy of everything — profile, categories, rooms, locations and items with their photos."
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 rounded-2xl bg-muted p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-foreground">Download backup</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              Saves a single .json file you can keep safe or move to another device.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting}
            className="h-11 shrink-0 rounded-xl px-5 text-sm font-bold"
          >
            {exporting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Download className="size-4" aria-hidden />
            )}
            {exporting ? 'Preparing…' : 'Download backup'}
          </Button>
        </div>

        {exportError ? <FormMessage tone="error">{exportError}</FormMessage> : null}
        {exportDone ? <FormMessage tone="success">{exportDone}</FormMessage> : null}

        <div className="h-px bg-border" />

        <div className="flex flex-col gap-2 rounded-2xl bg-muted p-4">
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-foreground">Restore from a backup file</p>
            <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
              Items that already exist (same name, room and exact spot) are skipped, so restoring twice never creates
              duplicates. Nothing is overwritten or deleted.
            </p>
          </div>
          <div>
            <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:bg-secondary focus-within:ring-4 focus-within:ring-primary/25">
              {restoring ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <FileUp className="size-4" aria-hidden />}
              Choose backup file
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(event) => void handleFileChange(event)}
                className="sr-only"
                aria-label="Choose a Kahan Hai backup file"
                disabled={restoring}
              />
            </label>
          </div>
        </div>

        {restoreError ? <FormMessage tone="error">{restoreError}</FormMessage> : null}
        {restoreResult ? <FormMessage tone="success">{restoreResult}</FormMessage> : null}

        {preview ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-primary/25 bg-secondary/60 p-4">
            <div>
              <p className="text-[15px] font-bold text-foreground">Ready to restore</p>
              <p className="mt-0.5 break-all text-sm text-muted-foreground">{preview.fileName}</p>
            </div>

            <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
              <div className="rounded-xl bg-card px-3 py-2">
                <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Items</dt>
                <dd className="mt-0.5 text-base font-extrabold text-foreground">{preview.backup.items.length}</dd>
              </div>
              <div className="rounded-xl bg-card px-3 py-2">
                <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Photos</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 text-base font-extrabold text-foreground">
                  <ImageIcon className="size-4 text-primary" aria-hidden />
                  {previewPhotos}
                </dd>
              </div>
              <div className="rounded-xl bg-card px-3 py-2">
                <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Categories</dt>
                <dd className="mt-0.5 text-base font-extrabold text-foreground">{preview.backup.categories.length}</dd>
              </div>
              <div className="rounded-xl bg-card px-3 py-2">
                <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Rooms</dt>
                <dd className="mt-0.5 text-base font-extrabold text-foreground">{preview.backup.rooms.length}</dd>
              </div>
              <div className="rounded-xl bg-card px-3 py-2">
                <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Locations</dt>
                <dd className="mt-0.5 text-base font-extrabold text-foreground">{preview.backup.locations.length}</dd>
              </div>
              <div className="rounded-xl bg-card px-3 py-2">
                <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Exported</dt>
                <dd className="mt-0.5 text-base font-extrabold text-foreground">{formatDate(preview.backup.exportedAt)}</dd>
              </div>
            </dl>

            {mode === 'cloud' ? (
              <p className="flex items-start gap-2 text-[13px] leading-relaxed text-muted-foreground">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                Restored items are added to your account and synced automatically. Large photo sets may take a little
                while to upload.
              </p>
            ) : null}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPreview(null)}
                disabled={restoring}
                className="h-11 rounded-xl border-border bg-card px-4 text-sm font-bold text-foreground hover:bg-muted"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void handleRestore()}
                disabled={restoring}
                className="h-11 rounded-xl px-5 text-sm font-bold"
              >
                {restoring ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {restoring ? 'Restoring…' : 'Restore these items'}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </SettingsCard>
  )
}
