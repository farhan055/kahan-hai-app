import {
  ChefHat,
  FileText,
  Glasses,
  MonitorSmartphone,
  Package,
  Shirt,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  documents: FileText,
  clothes: Shirt,
  electronics: MonitorSmartphone,
  kitchen: ChefHat,
  tools: Wrench,
  accessories: Glasses,
  others: Package,
}

export function iconForCategory(name: string): LucideIcon {
  return CATEGORY_ICONS[name.trim().toLowerCase()] ?? Package
}
