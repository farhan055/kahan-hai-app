'use client'

import { RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function OfflineRetry() {
  return (
    <Button
      type="button"
      onClick={() => window.location.reload()}
      className="mt-6 h-12 rounded-xl px-6 text-[15px] font-bold"
    >
      <RotateCw className="size-4" aria-hidden />
      Try again
    </Button>
  )
}
