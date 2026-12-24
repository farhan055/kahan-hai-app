export type PreparedPrivacyUpdate = {
  documentType: 'privacy_policy'
  version: string
  title: string
  summary: string
  changes: string[]
  changeLevel: 'routine' | 'material'
  effectiveDate: string
  ctaLabel: string
  ctaUrl: string
}

/**
 * The prepared 24 December 2026 Privacy Policy update email. It is only rendered for previews
 * and admin test copies until an administrator publishes it and processes the delivery queue.
 */
export const PRIVACY_POLICY_UPDATE: PreparedPrivacyUpdate = {
  documentType: 'privacy_policy',
  version: '2026.12',
  title: 'Privacy Policy updated — 24 December 2026',
  summary:
    'We updated our Privacy Policy to explain the new Capture with Camera option, the browser permissions Kahan Hai? can ask for, and the emails and browser alerts you can choose to receive.',
  changes: [
    'Added a section on camera capture: camera access is requested only when you choose Capture with Camera, and live previews are never recorded or uploaded.',
    'Explained how gallery uploads and camera photos are compressed, stored in Supabase Storage and deleted.',
    'Added a plain-language overview of browser permissions for camera, photos and notifications, including what happens if you say no.',
    'Described the emails Kahan Hai? sends, the notification settings you control, and how delivery status is recorded.',
    'Clarified data retention, security and your choices for email notifications and browser alerts.',
  ],
  changeLevel: 'material',
  effectiveDate: '2026-12-24',
  ctaLabel: 'View Updated Privacy Policy',
  ctaUrl: 'https://v0-kahanhai.vercel.app/privacy-policy',
}
