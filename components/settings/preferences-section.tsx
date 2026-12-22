'use client'

import { SlidersHorizontal } from 'lucide-react'
import { useAppData } from '@/components/providers/app-data-provider'
import { SettingsCard } from '@/components/settings/settings-card'
import { SwitchRow } from '@/components/ui/switch'

export function PreferencesSection() {
  const { preferences, updatePreferences } = useAppData()

  return (
    <SettingsCard
      id="preferences"
      title="Preferences"
      icon={SlidersHorizontal}
      description="Small tweaks that follow you on this device."
    >
      <div className="flex flex-col divide-y divide-border">
        <SwitchRow
          id="pref-confirm-delete"
          label="Ask before deleting"
          description="Show a confirmation dialog before an item is removed."
          checked={preferences.confirmDelete}
          onCheckedChange={(checked) => updatePreferences({ confirmDelete: checked })}
        />
        <SwitchRow
          id="pref-show-photos"
          label="Show item photos"
          description="Turn off to replace photos with a simple icon across the app."
          checked={preferences.showPhotos}
          onCheckedChange={(checked) => updatePreferences({ showPhotos: checked })}
        />
      </div>
    </SettingsCard>
  )
}
