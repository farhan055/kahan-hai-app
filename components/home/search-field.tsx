
'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type SearchFieldProps = {
  id?: string
  className?: string
  placeholder?: string
}

export function SearchField({
  id = 'home-search',
  className,
  placeholder = 'Search items, rooms, categories…',
}: SearchFieldProps) {
  const router = useRouter()
  const [value, setValue] = useState('')

  const isNativeAndroid =
    Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = value.trim()
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : '/search')
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn(
        'relative',
        isNativeAndroid ? 'w-full' : '',
        className
      )}
    >
      <label htmlFor={id} className="sr-only">
        Search saved items
      </label>

      <Search
        className={cn(
          'pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground',
          isNativeAndroid ? 'start-4 size-[21px]' : ''
        )}
        aria-hidden
      />

      <Input
        id={id}
        name="q"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className={cn(
          'pl-12 pr-12 [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:appearance-none',
          isNativeAndroid
            ? 'h-[54px] rounded-2xl border-border/70 bg-card px-12 text-[15px] shadow-sm placeholder:text-muted-foreground/80 focus-visible:ring-2 focus-visible:ring-primary/20'
            : ''
        )}
      />

      {value ? (
        <button
          type="button"
          onClick={() => setValue('')}
          aria-label="Clear search"
          className={cn(
            'absolute end-2.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
            isNativeAndroid ? 'end-3 size-9' : ''
          )}
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </form>
  )
}
