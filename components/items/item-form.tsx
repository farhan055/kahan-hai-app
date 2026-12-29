
'use client'

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Camera, ImagePlus, Loader2, Plus, Trash2, X } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { CameraCapture } from '@/components/items/camera-capture'
import { useAppData } from '@/components/providers/app-data-provider'
import { Button } from '@/components/ui/button'
import { Field, FormMessage } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { IMAGE_ACCEPT, LIMITS } from '@/lib/defaults'
import { compressImageFile } from '@/lib/images'
import type { ItemRecord } from '@/lib/types'
import { cn } from '@/lib/utils'

const isNativeAndroid =
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

type ItemFormProps = {
  item?: ItemRecord
}

type InlineAddProps = {
  id: string
  label: string
  placeholder: string
  maxLength: number
  pending: boolean
  error: string | null
  onAdd: (name: string) => Promise<boolean>
}

function InlineAdd({
  id,
  label,
  placeholder,
  maxLength,
  pending,
  error,
  onAdd,
}: InlineAddProps) {
  const [name, setName] = useState('')

  async function handleAdd() {
    const value = name.trim()
    if (!value) return
    const added = await onAdd(value)
    if (added) setName('')
  }

  return (
    <div
      className={cn(
        'mt-2 flex flex-col gap-1.5 rounded-2xl bg-muted p-3',
        isNativeAndroid && 'mt-3 gap-2 rounded-[18px] p-3.5',
      )}
    >
      <label
        htmlFor={id}
        className="text-xs font-bold uppercase tracking-wide text-muted-foreground"
      >
        {label}
      </label>

      <div className="flex gap-2">
        <Input
          id={id}
          value={name}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              void handleAdd()
            }
          }}
          className={cn(
            'h-11 bg-card text-sm',
            isNativeAndroid && 'h-12 rounded-xl',
          )}
        />

        <Button
          type="button"
          variant="outline"
          onClick={() => void handleAdd()}
          disabled={pending || !name.trim()}
          className={cn(
            'h-11 shrink-0 rounded-xl border-border bg-card px-4 text-sm font-bold text-foreground hover:bg-secondary',
            isNativeAndroid && 'h-12 px-5',
          )}
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            'Add'
          )}
        </Button>
      </div>

      {error ? (
        <p className="text-[13px] text-destructive">{error}</p>
      ) : null}
    </div>
  )
}

export function ItemForm({ item }: ItemFormProps) {
  const router = useRouter()

  const {
    status,
    categories,
    rooms,
    locations,
    getImageUrl,
    addItem,
    updateItem,
    addCategory,
    addRoom,
    addLocation,
  } = useAppData()

  const isEdit = Boolean(item)

  const [name, setName] = useState(item?.name ?? '')
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? '')
  const [roomId, setRoomId] = useState(item?.roomId ?? '')
  const [locationId, setLocationId] = useState(item?.locationId ?? '')
  const [exactLocation, setExactLocation] = useState(item?.exactLocation ?? '')
  const [notes, setNotes] = useState(item?.notes ?? '')

  const [imageData, setImageData] = useState<string | null>(item?.imageData ?? null)
  const [imageTouched, setImageTouched] = useState(false)
  const [imageBusy, setImageBusy] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const [cameraOpen, setCameraOpen] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraButtonRef = useRef<HTMLButtonElement>(null)

  const [newCategoryOpen, setNewCategoryOpen] = useState(false)
  const [newRoomOpen, setNewRoomOpen] = useState(false)
  const [newLocationOpen, setNewLocationOpen] = useState(false)

  const [inlineBusy, setInlineBusy] = useState<
    'category' | 'room' | 'location' | null
  >(null)

  const [inlineError, setInlineError] = useState<{
    category?: string | null
    room?: string | null
    location?: string | null
  }>({})

  const [nameError, setNameError] = useState<string | null>(null)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [placementError, setPlacementError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const savedImageUrl = item ? getImageUrl(item) : undefined
  const previewSrc = imageTouched ? imageData : (imageData ?? savedImageUrl ?? null)

  const roomLocations = locations.filter((location) => {
    if (!roomId) return true
    return location.roomId === null || location.roomId === roomId
  })

  const selectedLocationHidden =
    locationId && !roomLocations.some((location) => location.id === locationId)

  async function applyImageFile(file: File) {
    setImageError(null)
    setImageBusy(true)

    try {
      const compressed = await compressImageFile(file)
      setImageData(compressed)
      setImageTouched(true)
    } catch (error) {
      setImageError(
        error instanceof Error ? error.message : 'Could not add that photo.',
      )
    } finally {
      setImageBusy(false)
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    await applyImageFile(file)
  }

  function handleCameraOpen() {
    setImageError(null)
    setCameraOpen(true)
  }

  function handleCameraClose() {
    setCameraOpen(false)
    window.requestAnimationFrame(() => cameraButtonRef.current?.focus())
  }

  async function handleCameraConfirm(file: File) {
    setCameraOpen(false)
    window.requestAnimationFrame(() => cameraButtonRef.current?.focus())
    await applyImageFile(file)
  }

  function handleChooseGalleryFromCamera() {
    setCameraOpen(false)
    window.requestAnimationFrame(() => cameraButtonRef.current?.focus())
    fileInputRef.current?.click()
  }

  function handleRemovePhoto() {
    setImageData(null)
    setImageTouched(true)
    setImageError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleRoomChange(nextRoomId: string) {
    setRoomId(nextRoomId)

    if (placementError) setPlacementError(null)
    if (!locationId) return

    const location = locations.find((entry) => entry.id === locationId)

    if (
      location &&
      location.roomId !== null &&
      location.roomId !== nextRoomId
    ) {
      setLocationId('')
    }
  }

  async function handleInlineCategory(rawName: string) {
    setInlineBusy('category')
    setInlineError((prev) => ({ ...prev, category: null }))

    const result = await addCategory(rawName)
    setInlineBusy(null)

    if (!result.ok) {
      setInlineError((prev) => ({ ...prev, category: result.error }))
      return false
    }

    setCategoryId(result.id)
    setCategoryError(null)
    setNewCategoryOpen(false)
    return true
  }

  async function handleInlineRoom(rawName: string) {
    setInlineBusy('room')
    setInlineError((prev) => ({ ...prev, room: null }))

    const result = await addRoom(rawName)
    setInlineBusy(null)

    if (!result.ok) {
      setInlineError((prev) => ({ ...prev, room: result.error }))
      return false
    }

    setRoomId(result.id)
    setPlacementError(null)
    setNewRoomOpen(false)
    return true
  }

  async function handleInlineLocation(rawName: string) {
    setInlineBusy('location')
    setInlineError((prev) => ({ ...prev, location: null }))

    const result = await addLocation(rawName, roomId || null)
    setInlineBusy(null)

    if (!result.ok) {
      setInlineError((prev) => ({ ...prev, location: result.error }))
      return false
    }

    setLocationId(result.id)
    setPlacementError(null)
    setNewLocationOpen(false)
    return true
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (pending || imageBusy) return

    const trimmedName = name.trim()

    const nextNameError = !trimmedName
      ? 'Give this item a name, e.g. “Laptop charger”.'
      : trimmedName.length > LIMITS.itemName
        ? `Name must be ${LIMITS.itemName} characters or fewer.`
        : null

    const nextCategoryError = !categoryId
      ? 'Choose a category for this item.'
      : null

    const nextPlacementError =
      !roomId && !locationId
        ? 'Choose a room or a storage location.'
        : null

    setNameError(nextNameError)
    setCategoryError(nextCategoryError)
    setPlacementError(nextPlacementError)
    setFormError(null)

    if (nextNameError || nextCategoryError || nextPlacementError) {
      const firstInvalid = nextNameError
        ? 'item-name'
        : nextCategoryError
          ? 'item-category'
          : 'item-room'

      window.requestAnimationFrame(() =>
        document.getElementById(firstInvalid)?.focus(),
      )

      return
    }

    setPending(true)

    const input = {
      name: trimmedName,
      categoryId: categoryId || null,
      roomId: roomId || null,
      locationId: locationId || null,
      exactLocation,
      notes,
      imageData: imageTouched ? imageData : (item?.imageData ?? null),
      imageCleared: imageTouched && imageData === null,
    }

    if (item) {
      const result = await updateItem(item.id, input)

      if (!result.ok) {
        setFormError(result.error)
        setPending(false)
        return
      }

      router.push(`/items/${item.id}`)
      return
    }

    const result = await addItem(input)

    if (!result.ok) {
      setFormError(result.error)
      setPending(false)
      return
    }

    router.push(`/items/${result.id}`)
  }

  if (status === 'loading') {
    return (
      <div
        role="status"
        className={cn(
          'flex flex-col gap-4',
          isNativeAndroid && 'gap-5',
        )}
      >
        <span className="sr-only">Loading form…</span>
        <div className="h-56 w-full animate-pulse rounded-3xl bg-muted" />
        <div className="h-12 w-full animate-pulse rounded-2xl bg-muted" />
        <div className="h-12 w-full animate-pulse rounded-2xl bg-muted" />
      </div>
    )
  }

  return (
    <>
      <form
        onSubmit={handleSubmit}
        noValidate
        className={cn(
          'flex flex-col gap-5',
          isNativeAndroid && 'gap-4',
        )}
      >
        {formError ? (
          <FormMessage tone="error">{formError}</FormMessage>
        ) : null}

        <section
          aria-labelledby="photo-heading"
          className={cn(
            'rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5',
            isNativeAndroid && 'rounded-[24px] p-4 shadow-sm',
          )}
        >
          <h2
            id="photo-heading"
            className="text-sm font-bold text-foreground"
          >
            Photo
          </h2>

          {previewSrc ? (
            <div className="mt-3">
              <div className="relative overflow-hidden rounded-2xl bg-secondary">
                {/* Local data URL preview of the picked or captured photo. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewSrc}
                  alt="Item photo preview"
                  className={cn(
                    'aspect-[4/3] w-full object-cover',
                    isNativeAndroid && 'max-h-[280px]',
                  )}
                />

                {imageBusy ? (
                  <div className="absolute inset-0 grid place-items-center bg-foreground/40 text-background">
                    <Loader2 className="size-7 animate-spin" aria-hidden />
                  </div>
                ) : null}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <label
                  className={cn(
                    'inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-within:ring-4 focus-within:ring-primary/20',
                    isNativeAndroid && 'h-11 flex-1 justify-center px-3',
                  )}
                >
                  <ImagePlus className="size-4" aria-hidden />
                  Change photo
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT}
                    onChange={(event) => void handleFileChange(event)}
                    aria-label="Change item photo"
                    className="sr-only"
                  />
                </label>

                <Button
                  ref={cameraButtonRef}
                  type="button"
                  variant="outline"
                  onClick={handleCameraOpen}
                  disabled={imageBusy || pending}
                  className={cn(
                    'h-10 rounded-xl border-border bg-card px-4 text-sm font-bold text-foreground hover:bg-muted',
                    isNativeAndroid && 'h-11 flex-1 px-3',
                  )}
                >
                  <Camera className="size-4" aria-hidden />
                  Camera
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleRemovePhoto}
                  disabled={imageBusy || pending}
                  className={cn(
                    'h-10 rounded-xl px-4 text-sm font-bold text-destructive hover:bg-destructive/10',
                    isNativeAndroid && 'h-11 w-full',
                  )}
                >
                  <Trash2 className="size-4" aria-hidden />
                  Remove photo
                </Button>
              </div>
            </div>
          ) : (
            <div
              className={cn(
                'mt-3 flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/35 bg-secondary/50 px-4 py-7 text-center',
                isNativeAndroid && 'gap-3 rounded-[20px] px-4 py-6',
              )}
            >
              <span
                className={cn(
                  'grid size-12 place-items-center rounded-2xl bg-card text-primary shadow-soft',
                  isNativeAndroid && 'size-14 rounded-[18px]',
                )}
              >
                {imageBusy ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden />
                ) : (
                  <Camera className="size-6" aria-hidden />
                )}
              </span>

              <span className="text-sm font-bold text-foreground">
                Add a photo
              </span>

              <span className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                Optional, but a photo makes finding it much faster. Capture
                one now or pick from your gallery — JPG, PNG, WEBP or GIF.
              </span>

              <div
                className={cn(
                  'mt-2 flex w-full flex-col gap-2 sm:w-auto sm:flex-row',
                  isNativeAndroid && 'mt-1',
                )}
              >
                <Button
                  ref={cameraButtonRef}
                  type="button"
                  onClick={handleCameraOpen}
                  disabled={imageBusy || pending}
                  className="h-11 rounded-xl px-5 text-sm font-bold"
                >
                  <Camera className="size-4" aria-hidden />
                  Capture with Camera
                </Button>

                <label
                  className={cn(
                    'inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-within:ring-4 focus-within:ring-primary/20',
                    (imageBusy || pending) && 'pointer-events-none opacity-50',
                  )}
                >
                  <ImagePlus className="size-4" aria-hidden />
                  Choose from gallery
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT}
                    onChange={(event) => void handleFileChange(event)}
                    aria-label="Add item photo"
                    disabled={imageBusy || pending}
                    className="sr-only"
                  />
                </label>
              </div>

              {imageBusy ? (
                <p
                  role="status"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Processing photo…
                </p>
              ) : null}
            </div>
          )}

          {imageError ? (
            <p role="alert" className="mt-2 text-[13px] text-destructive">
              {imageError}
            </p>
          ) : null}
        </section>

        <section
          aria-labelledby="details-heading"
          className={cn(
            'flex flex-col gap-4 rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5',
            isNativeAndroid && 'gap-5 rounded-[24px] p-4 shadow-sm',
          )}
        >
          <h2
            id="details-heading"
            className="text-sm font-bold text-foreground"
          >
            Details
          </h2>

          <Field
            id="item-name"
            label="Item name"
            required
            error={nameError}
          >
            <Input
              id="item-name"
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                if (nameError) setNameError(null)
              }}
              maxLength={LIMITS.itemName}
              placeholder="e.g. Laptop charger, Passport, Winter jacket"
              autoComplete="off"
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? 'item-name-error' : undefined}
              autoFocus={!isEdit}
              className={cn(isNativeAndroid && 'h-12 rounded-xl')}
            />
          </Field>

          <Field
            id="item-category"
            label="Category"
            required
            error={categoryError}
          >
            <Select
              id="item-category"
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value)
                if (categoryError) setCategoryError(null)
              }}
              aria-invalid={Boolean(categoryError)}
              aria-describedby={
                categoryError ? 'item-category-error' : undefined
              }
              className={cn(isNativeAndroid && 'h-12 rounded-xl')}
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>

            <button
              type="button"
              onClick={() => {
                setNewCategoryOpen((value) => !value)
                setInlineError((prev) => ({ ...prev, category: null }))
              }}
              aria-expanded={newCategoryOpen}
              className="mt-1.5 inline-flex min-h-9 w-fit items-center gap-1.5 text-sm font-bold text-primary hover:underline"
            >
              {newCategoryOpen ? (
                <X className="size-4" aria-hidden />
              ) : (
                <Plus className="size-4" aria-hidden />
              )}
              {newCategoryOpen ? 'Cancel' : 'New category'}
            </button>

            {newCategoryOpen ? (
              <InlineAdd
                id="new-category-name"
                label="New category name"
                placeholder="e.g. Books"
                maxLength={LIMITS.categoryName}
                pending={inlineBusy === 'category'}
                error={inlineError.category ?? null}
                onAdd={handleInlineCategory}
              />
            ) : null}
          </Field>

          <Field
            id="item-room"
            label="Room"
            required
            error={placementError}
          >
            <Select
              id="item-room"
              value={roomId}
              onChange={(event) => handleRoomChange(event.target.value)}
              aria-invalid={Boolean(placementError)}
              aria-describedby={
                placementError ? 'item-room-error' : undefined
              }
              className={cn(isNativeAndroid && 'h-12 rounded-xl')}
            >
              <option value="">Select a room</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </Select>

            <button
              type="button"
              onClick={() => {
                setNewRoomOpen((value) => !value)
                setInlineError((prev) => ({ ...prev, room: null }))
              }}
              aria-expanded={newRoomOpen}
              className="mt-1.5 inline-flex min-h-9 w-fit items-center gap-1.5 text-sm font-bold text-primary hover:underline"
            >
              {newRoomOpen ? (
                <X className="size-4" aria-hidden />
              ) : (
                <Plus className="size-4" aria-hidden />
              )}
              {newRoomOpen ? 'Cancel' : 'New room'}
            </button>

            {newRoomOpen ? (
              <InlineAdd
                id="new-room-name"
                label="New room name"
                placeholder="e.g. Study Room"
                maxLength={LIMITS.roomName}
                pending={inlineBusy === 'room'}
                error={inlineError.room ?? null}
                onAdd={handleInlineRoom}
              />
            ) : null}
          </Field>

          <Field
            id="item-location"
            label="Storage location"
            hint="A spot type like Drawer, Shelf, Cupboard or Box. Choose a room above, or use this on its own."
          >
            <Select
              id="item-location"
              value={locationId}
              onChange={(event) => {
                setLocationId(event.target.value)
                if (placementError) setPlacementError(null)
              }}
              aria-invalid={Boolean(placementError)}
              aria-describedby={
                placementError
                  ? 'item-location-hint item-room-error'
                  : 'item-location-hint'
              }
              className={cn(isNativeAndroid && 'h-12 rounded-xl')}
            >
              <option value="">Select a storage location</option>

              {selectedLocationHidden ? (
                <option value={locationId}>
                  {locations.find((location) => location.id === locationId)
                    ?.name ?? 'Saved location'}
                </option>
              ) : null}

              {roomLocations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </Select>

            <button
              type="button"
              onClick={() => {
                setNewLocationOpen((value) => !value)
                setInlineError((prev) => ({ ...prev, location: null }))
              }}
              aria-expanded={newLocationOpen}
              className="mt-1.5 inline-flex min-h-9 w-fit items-center gap-1.5 text-sm font-bold text-primary hover:underline"
            >
              {newLocationOpen ? (
                <X className="size-4" aria-hidden />
              ) : (
                <Plus className="size-4" aria-hidden />
              )}
              {newLocationOpen ? 'Cancel' : 'New location'}
            </button>

            {newLocationOpen ? (
              <InlineAdd
                id="new-location-name"
                label="New location name"
                placeholder="e.g. Top shelf"
                maxLength={LIMITS.locationName}
                pending={inlineBusy === 'location'}
                error={inlineError.location ?? null}
                onAdd={handleInlineLocation}
              />
            ) : null}
          </Field>

          <Field
            id="item-exact-location"
            label="Exact storage location"
            hint="Optional — the precise spot inside the room."
          >
            <Input
              id="item-exact-location"
              value={exactLocation}
              onChange={(event) => setExactLocation(event.target.value)}
              maxLength={LIMITS.exactLocation}
              placeholder="e.g. Top shelf of the wardrobe, inside the blue box"
              autoComplete="off"
              aria-describedby="item-exact-location-hint"
              className={cn(isNativeAndroid && 'h-12 rounded-xl')}
            />
          </Field>

          <Field
            id="item-notes"
            label="Notes"
            hint="Optional — anything useful to remember."
          >
            <Textarea
              id="item-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={LIMITS.notes}
              placeholder="e.g. Bought last summer, spare key inside the pouch"
              className={cn(isNativeAndroid && 'min-h-28 rounded-xl')}
              aria-describedby="item-notes-hint"
            />
          </Field>
        </section>

        <div
          className={cn(
            'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
            isNativeAndroid && 'gap-3 pt-1',
          )}
        >
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(item ? `/items/${item.id}` : '/home')}
            disabled={pending}
            className={cn(
              'h-12 rounded-xl border-border bg-card px-5 text-[15px] font-bold text-foreground hover:bg-muted',
              isNativeAndroid && 'h-12 w-full rounded-2xl',
            )}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={pending || imageBusy}
            className={cn(
              'h-12 rounded-xl px-6 text-[15px] font-bold',
              isNativeAndroid && 'h-[52px] w-full rounded-2xl text-base',
            )}
          >
            {pending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : null}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Add item'}
          </Button>
        </div>

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          {isEdit ? (
            <>
              Need to go back?{' '}
              <Link
                href={`/items/${item?.id}`}
                className="font-bold text-primary hover:underline"
              >
                Return to item
              </Link>
            </>
          ) : null}
        </p>
      </form>

      {cameraOpen ? (
        <CameraCapture
          onClose={handleCameraClose}
          onConfirm={(file) => void handleCameraConfirm(file)}
          onChooseGallery={handleChooseGalleryFromCamera}
        />
      ) : null}
    </>
  )
}
