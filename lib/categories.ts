import {
  ChefHat,
  FileText,
  LayoutGrid,
  MonitorSmartphone,
  Package,
  Shirt,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

export type CategoryId = 'all' | 'documents' | 'clothes' | 'electronics' | 'kitchen' | 'tools' | 'others'

export type Category = {
  id: CategoryId
  label: string
  icon: LucideIcon
  count: number
}

export const CATEGORIES: Category[] = [
  { id: 'all', label: 'All', icon: LayoutGrid, count: 80 },
  { id: 'documents', label: 'Documents', icon: FileText, count: 12 },
  { id: 'clothes', label: 'Clothes', icon: Shirt, count: 18 },
  { id: 'electronics', label: 'Electronics', icon: MonitorSmartphone, count: 15 },
  { id: 'kitchen', label: 'Kitchen', icon: ChefHat, count: 10 },
  { id: 'tools', label: 'Tools', icon: Wrench, count: 8 },
  { id: 'others', label: 'Others', icon: Package, count: 7 },
]
