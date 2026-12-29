
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Camera, CameraOff, Check, ImagePlus, Loader2, RefreshCw, RotateCcw, X } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type CameraErrorInfo = {
  title: string
  message: string
  retryable: boolean
}

type CameraStatus = 'starting' | 'streaming' | 'captured' | 'error'

type CameraCaptureProps = {
  onClose: () => void
  onConfirm: (file: File) => void
  onChooseGallery: () => void
}

const CAPTURE_MAX_EDGE = 2000
const CAPTURE_QUALITY = 0.92

const isNativeAndroid =
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

const UNSUPPORTED_ERROR: CameraErrorInfo = {
  title: 'Camera capture is not available here',
  message:
    'This browser or device does not support camera capture, or the page is not on a secure connection. You can still add a photo from your gallery.',
  retryable: false,
}

function mapCameraError(error: unknown): CameraErrorInfo {
  const name = error instanceof Error ? error.name : ''

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    name === 'SecurityError'
  ) {
    return {
      title: 'Camera permission is blocked',
      message:
        'Kahan Hai? cannot use your camera because permission was denied. Allow camera access for this site in your browser settings and try again — or choose a photo from your gallery instead.',
      retryable: true,
    }
  }

  if (
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError' ||
    name === 'OverconstrainedError'
  ) {
    return {
      title: 'No camera found on this device',
      message:
        'We could not find a camera here. You can still add a photo from your gallery.',
      retryable: false,
    }
  }

  if (
    name === 'NotReadableError' ||
    name === 'TrackStartError' ||
    name === 'AbortError'
  ) {
    return {
      title: 'Camera is busy',
      message:
        'Another app or browser tab is using the camera. Close it and try again, or add a photo from your gallery.',
      retryable: true,
    }
  }

  return {
    title: 'Could not start the camera',
    message:
      'Something went wrong while opening the camera. Try again, or add a photo from your gallery.',
    retryable: true,
  }
}

export function CameraCapture({
  onClose,
  onConfirm,
  onChooseGallery,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const runRef = useRef(0)

  const [status, setStatus] = useState<CameraStatus>('starting')
  const [error, setError] = useState<CameraErrorInfo | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [capturedFile, setCapturedFile] = useState<File | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [videoReady, setVideoReady] = useState(false)

  const releaseStream = useCallback(() => {
    runRef.current += 1

    const stream = streamRef.current
    streamRef.current = null

    stream?.getTracks().forEach((track) => track.stop())

    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const releasePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }

    setPreviewUrl(null)
    setCapturedFile(null)
  }, [])

  const startCamera = useCallback(async () => {
    const runId = ++runRef.current

    setStatus('starting')
    setError(null)
    setVideoReady(false)
    releasePreview()

    if (
      typeof window === 'undefined' ||
      !window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setError(UNSUPPORTED_ERROR)
      setStatus('error')
      return
    }

    const previous = streamRef.current
    streamRef.current = null
    previous?.getTracks().forEach((track) => track.stop())

    let stream: MediaStream

    try {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
          audio: false,
        })
      } catch (firstError) {
        const name = firstError instanceof Error ? firstError.name : ''

        if (
          name !== 'OverconstrainedError' &&
          name !== 'ConstraintNotSatisfiedError'
        ) {
          throw firstError
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        })
      }
    } catch (cameraError) {
      if (runId !== runRef.current) return

      setError(mapCameraError(cameraError))
      setStatus('error')
      return
    }

    // A newer attempt or an unmount happened while permission was pending.
    if (runId !== runRef.current) {
      stream.getTracks().forEach((track) => track.stop())
      return
    }

    streamRef.current = stream

    const video = videoRef.current

    if (!video) {
      stream.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      return
    }

    video.srcObject = stream

    try {
      await video.play()
    } catch {
      // Some browsers reject play() until metadata loads; onPlaying below still flips the status.
    }
  }, [releasePreview])

  useEffect(() => {
    void startCamera()

    return () => {
      releaseStream()

      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }

      previewUrlRef.current = null
    }
  }, [releaseStream, startCamera])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  function handleShoot() {
    const video = videoRef.current

    if (!video || capturing || status !== 'streaming') return

    if (
      video.readyState < 2 ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return
    }

    setCapturing(true)

    const scale = Math.min(
      1,
      CAPTURE_MAX_EDGE / Math.max(video.videoWidth, video.videoHeight),
    )

    const width = Math.max(1, Math.round(video.videoWidth * scale))
    const height = Math.max(1, Math.round(video.videoHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')

    if (!context) {
      setCapturing(false)

      setError({
        title: 'Could not capture the photo',
        message:
          'Your browser could not process the camera image. Please try again, or add a photo from your gallery.',
        retryable: true,
      })

      setStatus('error')
      return
    }

    context.drawImage(video, 0, 0, width, height)

    canvas.toBlob(
      (blob) => {
        setCapturing(false)

        if (!blob) {
          setError({
            title: 'Could not capture the photo',
            message:
              'Your browser could not save the camera image. Please try again, or add a photo from your gallery.',
            retryable: true,
          })

          setStatus('error')
          return
        }

        releasePreview()

        const url = URL.createObjectURL(blob)
        previewUrlRef.current = url
        setPreviewUrl(url)

        setCapturedFile(
          new File([blob], `kahan-hai-camera-${Date.now()}.jpg`, {
            type: 'image/jpeg',
          }),
        )

        setStatus('captured')
      },
      'image/jpeg',
      CAPTURE_QUALITY,
    )
  }

  function handleRetake() {
    releasePreview()

    const stream = streamRef.current

    const hasLiveTrack = Boolean(
      stream?.getVideoTracks().some((track) => track.readyState === 'live'),
    )

    if (!hasLiveTrack) {
      void startCamera()
      return
    }

    setStatus('streaming')

    const video = videoRef.current

    if (video) {
      void video.play().catch(() => undefined)
    }
  }

  function handleConfirm() {
    if (!capturedFile) return
    onConfirm(capturedFile)
  }

  const showError = status === 'error' && error !== null

  if (typeof document === 'undefined') return null

  // Portaled to <body> so page-level transform animations cannot offset the fixed overlay.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-capture-title"
      aria-describedby="camera-capture-description"
      className={cn(
        'fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6',
        isNativeAndroid && 'items-stretch justify-center',
      )}
    >
      <button
        type="button"
        data-no-press
        aria-label="Close camera"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-foreground/60 backdrop-blur-sm"
      />

      <div
        className={cn(
          'relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-border bg-card shadow-card sm:rounded-3xl',
          isNativeAndroid &&
            'h-full max-h-dvh w-full max-w-none rounded-none border-0 shadow-none',
        )}
      >
        <div
          className={cn(
            'flex items-start justify-between gap-3 border-b border-border px-5 py-4',
            isNativeAndroid && 'shrink-0 px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))]',
          )}
        >
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">
              Camera
            </p>

            <h2
              id="camera-capture-title"
              className={cn(
                'mt-0.5 text-lg font-extrabold tracking-tight text-foreground',
                isNativeAndroid && 'text-xl',
              )}
            >
              Capture with Camera
            </h2>

            <p
              id="camera-capture-description"
              className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground"
            >
              Take a photo right now. Nothing is saved until you tap Use photo.
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close camera"
            className={cn(
              'grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20',
              isNativeAndroid && 'size-11 rounded-2xl bg-muted/70',
            )}
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div
          className={cn(
            'flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4',
            isNativeAndroid && 'gap-4 px-4 py-4',
          )}
        >
          <div
            className={cn(
              'relative overflow-hidden rounded-2xl bg-foreground',
              isNativeAndroid && 'flex-1 rounded-[24px]',
            )}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              aria-hidden
              onPlaying={() => {
                setVideoReady(true)
                setStatus((current) =>
                  current === 'starting' ? 'streaming' : current,
                )
              }}
              className={cn(
                'aspect-[4/3] w-full object-cover',
                isNativeAndroid && 'h-full min-h-[240px] aspect-auto',
                status === 'starting' && 'opacity-0',
                (status === 'error' || status === 'captured') && 'hidden',
              )}
            />

            {status === 'captured' && previewUrl ? (
              // Local object URL preview of the frame that was just captured.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Captured photo preview"
                className={cn(
                  'aspect-[4/3] w-full object-cover',
                  isNativeAndroid && 'h-full min-h-[240px] aspect-auto',
                )}
              />
            ) : null}

            {status === 'starting' ? (
              <div
                role="status"
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-foreground/80 px-6 text-center text-background"
              >
                <Loader2 className="size-7 animate-spin" aria-hidden />

                <p className="text-sm font-bold">Starting camera…</p>

                <p className="max-w-xs text-xs leading-relaxed text-background/80">
                  If your browser asks for permission, choose Allow to see the live preview.
                </p>
              </div>
            ) : null}

            {showError && error ? (
              <div
                className={cn(
                  'flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-muted px-6 text-center',
                  isNativeAndroid && 'min-h-[260px] aspect-auto',
                )}
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-card text-destructive shadow-soft">
                  <CameraOff className="size-6" aria-hidden />
                </span>

                <p className="text-sm font-bold text-foreground">
                  {error.title}
                </p>

                <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                  {error.message}
                </p>
              </div>
            ) : null}
          </div>

          <div aria-live="polite" className="sr-only">
            {status === 'starting'
              ? 'Starting camera'
              : status === 'streaming'
                ? 'Camera ready'
                : status === 'captured'
                  ? 'Photo captured. Preview ready.'
                  : error
                    ? error.title
                    : ''}
          </div>

          {showError && error ? (
            <div
              className={cn(
                'flex flex-col gap-2',
                isNativeAndroid && 'shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]',
              )}
            >
              {error.retryable ? (
                <Button
                  type="button"
                  onClick={() => void startCamera()}
                  className="h-12 rounded-xl px-5 text-[15px] font-bold"
                >
                  <RefreshCw className="size-4" aria-hidden />
                  Try again
                </Button>
              ) : null}

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onChooseGallery}
                  className="h-12 flex-1 rounded-xl border-border bg-card px-5 text-[15px] font-bold text-foreground hover:bg-muted"
                >
                  <ImagePlus className="size-4" aria-hidden />
                  Choose from gallery
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  className="h-12 flex-1 rounded-xl border-border bg-card px-5 text-[15px] font-bold text-foreground hover:bg-muted"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : status === 'captured' ? (
            <div
              className={cn(
                'flex flex-col gap-2',
                isNativeAndroid && 'shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]',
              )}
            >
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRetake}
                  className={cn(
                    'h-12 rounded-xl border-border bg-card px-4 text-[15px] font-bold text-foreground hover:bg-muted',
                    isNativeAndroid && 'h-[52px] rounded-2xl',
                  )}
                >
                  <RotateCcw className="size-4" aria-hidden />
                  Retake
                </Button>

                <Button
                  type="button"
                  onClick={handleConfirm}
                  disabled={!capturedFile}
                  className={cn(
                    'h-12 rounded-xl px-4 text-[15px] font-bold',
                    isNativeAndroid && 'h-[52px] rounded-2xl',
                  )}
                >
                  <Check className="size-4" aria-hidden />
                  Use photo
                </Button>
              </div>

              <p className="text-center text-xs leading-relaxed text-muted-foreground">
                Use photo adds it to this item. You can still remove or replace it before saving.
              </p>
            </div>
          ) : (
            <div
              className={cn(
                'flex flex-col gap-2',
                isNativeAndroid && 'shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]',
              )}
            >
              <Button
                type="button"
                onClick={handleShoot}
                disabled={status !== 'streaming' || !videoReady || capturing}
                className={cn(
                  'h-12 rounded-xl px-5 text-[15px] font-bold',
                  isNativeAndroid && 'h-[56px] rounded-2xl text-base',
                )}
              >
                {capturing ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Camera className="size-4" aria-hidden />
                )}
                {capturing ? 'Capturing…' : 'Take photo'}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className={cn(
                  'h-12 rounded-xl border-border bg-card px-5 text-[15px] font-bold text-foreground hover:bg-muted',
                  isNativeAndroid && 'h-[50px] rounded-2xl',
                )}
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
