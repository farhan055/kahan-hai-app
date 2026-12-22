export const DEFAULT_CATEGORY_NAMES = [
  'Documents',
  'Clothes',
  'Electronics',
  'Kitchen',
  'Tools',
  'Accessories',
  'Others',
]

export const DEFAULT_ROOM_NAMES = ['Bedroom', 'Living Room', 'Kitchen', 'Bathroom', 'Store Room', 'Wardrobe']

export const DEFAULT_LOCATION_NAMES = ['Drawer', 'Shelf', 'Cupboard', 'Cabinet', 'Box', 'Bag', 'Rack']

export const LIMITS = {
  itemName: 120,
  categoryName: 40,
  roomName: 40,
  locationName: 60,
  exactLocation: 160,
  notes: 2000,
  personName: 60,
  backupImageChars: 3_000_000,
} as const

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif'

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
