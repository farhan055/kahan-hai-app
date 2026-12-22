'use client'

import { useMemo, useState } from 'react'
import { MapPin, Warehouse } from 'lucide-react'
import { type ManagedEntry, NameManager } from '@/components/manage/name-manager'
import { useAppData } from '@/components/providers/app-data-provider'
import { PageLoading } from '@/components/ui/page-loading'
import { Select } from '@/components/ui/select'
import { LIMITS } from '@/lib/defaults'

export function RoomsView() {
  const { status, items, rooms, locations, addRoom, deleteRoom, addLocation, deleteLocation } = useAppData()
  const [locationRoomId, setLocationRoomId] = useState('')

  const roomCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of items) {
      if (!item.roomId) continue
      map.set(item.roomId, (map.get(item.roomId) ?? 0) + 1)
    }
    return map
  }, [items])

  const locationCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of items) {
      if (!item.locationId) continue
      map.set(item.locationId, (map.get(item.locationId) ?? 0) + 1)
    }
    return map
  }, [items])

  if (status === 'loading') return <PageLoading />

  const roomEntries: ManagedEntry[] = rooms.map((room) => {
    const count = roomCounts.get(room.id) ?? 0
    return {
      id: room.id,
      name: room.name,
      icon: Warehouse,
      count,
      detail: `${count} ${count === 1 ? 'item' : 'items'}`,
    }
  })

  const locationEntries: ManagedEntry[] = locations.map((location) => {
    const count = locationCounts.get(location.id) ?? 0
    const room = location.roomId ? rooms.find((entry) => entry.id === location.roomId) : undefined
    return {
      id: location.id,
      name: location.name,
      icon: MapPin,
      count,
      detail: `${count} ${count === 1 ? 'item' : 'items'} · ${room ? room.name : 'Any room'}`,
    }
  })

  return (
    <div className="fade-up mx-auto flex w-full max-w-3xl flex-col gap-8">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Rooms &amp; locations</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          Add more rooms to keep big homes organised, or refine the spot types you use every day.
        </p>
      </header>

      <NameManager
        title="Rooms"
        description="Where in the house do you keep your things?"
        addLabel="Add room"
        placeholder="e.g. Study Room, Garage…"
        maxLength={LIMITS.roomName}
        entries={roomEntries}
        emptyText="No rooms yet. Add your first one above."
        onAdd={addRoom}
        onDelete={deleteRoom}
        deleteTitle={(entry) => `Delete "${entry.name}"?`}
        deleteDescription={(entry) =>
          entry.count > 0
            ? `${entry.count} ${entry.count === 1 ? 'item uses' : 'items use'} this room and will have no room set. Your items are not deleted.`
            : 'This room is empty. Locations linked to it stay, but lose the room link.'
        }
      />

      <NameManager
        title="Saved locations"
        description="Spot types like Drawer, Shelf or Box. Optionally link a location to a room."
        addLabel="Add location"
        placeholder="e.g. Top shelf, Locker…"
        maxLength={LIMITS.locationName}
        entries={locationEntries}
        emptyText="No saved locations yet. Add your first one above."
        addControls={
          <div className="flex flex-col gap-1.5">
            <label htmlFor="location-room" className="text-sm font-bold text-foreground">
              Link to room <span className="font-medium text-muted-foreground">(optional)</span>
            </label>
            <Select
              id="location-room"
              value={locationRoomId}
              onChange={(event) => setLocationRoomId(event.target.value)}
            >
              <option value="">Any room</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </Select>
          </div>
        }
        onAdd={(name) => addLocation(name, locationRoomId || null)}
        onDelete={deleteLocation}
        deleteTitle={(entry) => `Delete "${entry.name}"?`}
        deleteDescription={(entry) =>
          entry.count > 0
            ? `${entry.count} ${entry.count === 1 ? 'item uses' : 'items use'} this location and will lose the link. Your items are not deleted.`
            : 'No items use this location. Deleting it cannot be undone.'
        }
      />
    </div>
  )
}
