import { PRIVACY_POLICY_UPDATE } from './privacy-update'
import { SUPPORT_CATEGORY_LABELS, type EmailConfig, type EmailData, type EmailKind, type RenderedEmail, type SupportCategory, type TransportName } from './types'

const FONT = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
const COLOR = {
  page: '#EEF4FF',
  card: '#FFFFFF',
  ink: '#10234B',
  body: '#34456B',
  muted: '#5C6F92',
  faint: '#8191AD',
  primary: '#1769F5',
  primaryStrong: '#0F4FD8',
  border: '#E1EAF8',
  tint: '#F6F9FF',
  warnBg: '#FFF8E8',
  warnBorder: '#F3D299',
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function sanitizeHeaderText(value: unknown, max = 160): string {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((entry): entry is string => typeof entry === 'string')
      .map((entry) => entry.trim())
      .filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split('\n')
      .map((entry) => entry.trim())
      .filter(Boolean)
  }
  return []
}

function safeHref(value: unknown, appUrl: string, fallbackPath = ''): string {
  const raw = asText(value).trim()
  if (raw.startsWith('/')) return `${appUrl}${raw}`
  if (raw) {
    try {
      const url = new URL(raw)
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString()
    } catch {
      // Fall through to the default target.
    }
  }
  return fallbackPath ? `${appUrl}${fallbackPath}` : appUrl
}

function formatLongDate(value: unknown): string {
  const raw = asText(value).trim()
  if (!raw) return ''
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00Z` : raw)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)
}

function formatTimestamp(value: unknown): string {
  const date = value ? new Date(String(value)) : new Date()
  if (Number.isNaN(date.getTime())) return ''
  return `${new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  }).format(date)} UTC`
}

function paragraphs(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p style="margin:0 0 14px 0;">${escapeHtml(block).replace(/\n/g, '<br />')}</p>`)
    .join('')
}

function bulletList(items: string[], tone: 'default' | 'warn' = 'default'): string {
  if (items.length === 0) return ''
  const color = tone === 'warn' ? COLOR.ink : COLOR.body
  const rows = items
    .map(
      (item) =>
        `<tr><td valign="top" style="width:18px;padding:0 0 8px 0;font-size:15px;line-height:1.6;color:${COLOR.primary};">•</td><td valign="top" style="padding:0 0 8px 0;font-size:15px;line-height:1.6;color:${color};">${escapeHtml(item)}</td></tr>`,
    )
    .join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px 0;">${rows}</table>`
}

function callout(innerHtml: string, tone: 'info' | 'warn' = 'info'): string {
  const background = tone === 'warn' ? COLOR.warnBg : COLOR.tint
  const border = tone === 'warn' ? COLOR.warnBorder : COLOR.border
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 18px 0;">
    <tr><td style="background-color:${background};border:1px solid ${border};border-radius:16px;padding:14px 16px;font-size:14px;line-height:1.6;color:${COLOR.body};">${innerHtml}</td></tr>
  </table>`
}

function detailRows(rows: Array<{ label: string; valueHtml: string }>): string {
  const trs = rows
    .map(
      ({ label, valueHtml }) => `<tr>
        <td valign="top" style="width:112px;padding:7px 12px 7px 0;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;line-height:1.6;color:${COLOR.muted};">${escapeHtml(label)}</td>
        <td valign="top" style="padding:7px 0;font-size:14px;line-height:1.6;color:${COLOR.ink};word-break:break-word;">${valueHtml}</td>
      </tr>`,
    )
    .join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px 0;background-color:${COLOR.tint};border:1px solid ${COLOR.border};border-radius:16px;">
    <tr><td style="padding:10px 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${trs}</table></td></tr>
  </table>`
}

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 6px 0;">
    <tr>
      <td align="center" bgcolor="${COLOR.primary}" style="border-radius:14px;background-color:${COLOR.primary};">
        <a href="${escapeHtml(href)}" target="_blank" rel="noopener" style="display:inline-block;padding:14px 26px;font-family:${FONT};font-size:15px;font-weight:700;line-height:1.2;color:#FFFFFF;text-decoration:none;border-radius:14px;">${escapeHtml(label)}</a>
      </td>
    </tr>
  </table>`
}

type LayoutInput = {
  config: EmailConfig
  subject: string
  preheader: string
  eyebrow?: string
  heading: string
  introHtml?: string
  bodyHtml: string
  cta?: { href: string; label: string }
  preferencesUrl?: string
  prefsNote?: string
  internal?: boolean
  senderEmail: string
}

function footerHtml({ config, preferencesUrl, prefsNote, internal, senderEmail }: Pick<LayoutInput, 'config' | 'preferencesUrl' | 'prefsNote' | 'internal' | 'senderEmail'>): string {
  const year = new Date().getFullYear()

  if (internal) {
    return `<p style="margin:0 0 6px 0;font-size:12px;font-weight:800;color:${COLOR.ink};">Kahan Hai? Support inbox</p>
      <p style="margin:0;font-size:12px;line-height:1.6;color:${COLOR.muted};">Internal notification sent automatically by the Kahan Hai? contact form from ${escapeHtml(senderEmail)}.</p>`
  }

  const prefsBlock = preferencesUrl
    ? `<p style="margin:0 0 8px 0;font-size:12px;line-height:1.6;color:${COLOR.muted};">${prefsNote ? `${escapeHtml(prefsNote)} ` : ''}<a href="${escapeHtml(preferencesUrl)}" style="color:${COLOR.primary};text-decoration:underline;">Manage notification preferences</a></p>`
    : prefsNote
      ? `<p style="margin:0 0 8px 0;font-size:12px;line-height:1.6;color:${COLOR.muted};">${escapeHtml(prefsNote)}</p>`
      : ''

  return `<p style="margin:0 0 8px 0;font-size:12px;line-height:1.6;color:${COLOR.muted};"><strong style="color:${COLOR.ink};">Kahan Hai?</strong> — Dhoondhna choro, Kahan Hai se poucho!</p>
    <p style="margin:0 0 8px 0;font-size:12px;line-height:1.6;color:${COLOR.muted};">
      <a href="mailto:${escapeHtml(config.supportEmail)}" style="color:${COLOR.primary};text-decoration:underline;">${escapeHtml(config.supportEmail)}</a>
      &nbsp;·&nbsp;
      <a href="${escapeHtml(config.appUrl)}/privacy-policy" style="color:${COLOR.muted};text-decoration:underline;">Privacy Policy</a>
      &nbsp;·&nbsp;
      <a href="${escapeHtml(config.appUrl)}/terms-of-service" style="color:${COLOR.muted};text-decoration:underline;">Terms of Service</a>
    </p>
    ${prefsBlock}
    <p style="margin:0 0 6px 0;font-size:12px;line-height:1.6;color:${COLOR.muted};">© ${year} Kahan Hai?. All rights reserved.</p>
    <p style="margin:0;font-size:11px;line-height:1.55;color:${COLOR.faint};">This automated email was sent by Kahan Hai? from ${escapeHtml(senderEmail)}. Need help? Write to ${escapeHtml(config.supportEmail)}.</p>`
}

function layout(input: LayoutInput): string {
  const { config, subject, preheader, eyebrow, heading, introHtml, bodyHtml, cta, senderEmail } = input
  const logoUrl = `${config.appUrl}/images/logo-email.png`

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(subject)}</title>
  <style>
    @media (max-width: 480px) {
      .kh-px { padding-left: 20px !important; padding-right: 20px !important; }
      .kh-h1 { font-size: 22px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${COLOR.page};font-family:${FONT};-webkit-font-smoothing:antialiased;">
  <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;color:${COLOR.page};">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${COLOR.page};">
    <tr>
      <td align="center" style="padding:24px 12px 28px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
          <tr>
            <td style="padding:0 4px 14px 4px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td width="60" valign="middle" style="width:60px;">
                    <a href="${escapeHtml(config.appUrl)}" target="_blank" rel="noopener" style="text-decoration:none;">
                      <img src="${escapeHtml(logoUrl)}" width="56" height="56" alt="Kahan Hai?" style="display:block;width:56px;height:56px;border:0;border-radius:14px;background-color:#FFFFFF;" />
                    </a>
                  </td>
                  <td valign="middle" style="padding-left:12px;">
                    <a href="${escapeHtml(config.appUrl)}" target="_blank" rel="noopener" style="text-decoration:none;font-size:20px;font-weight:800;letter-spacing:-0.3px;color:${COLOR.ink};">Kahan Hai?</a>
                    <div style="margin-top:2px;font-size:12px;font-weight:700;color:${COLOR.primary};">Dhoondhna choro, Kahan Hai se poucho!</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:${COLOR.card};border:1px solid ${COLOR.border};border-radius:24px;overflow:hidden;">
              <div style="height:6px;background-color:${COLOR.primary};background-image:linear-gradient(90deg, ${COLOR.primary} 0%, #60A5FA 100%);font-size:0;line-height:0;">&nbsp;</div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td class="kh-px" style="padding:30px 28px 8px 28px;">
                    ${eyebrow ? `<p style="margin:0 0 8px 0;font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:${COLOR.primary};">${escapeHtml(eyebrow)}</p>` : ''}
                    <h1 class="kh-h1" style="margin:0 0 14px 0;font-size:24px;line-height:1.28;font-weight:800;letter-spacing:-0.4px;color:${COLOR.ink};">${escapeHtml(heading)}</h1>
                    ${introHtml ? `<div style="font-size:15px;line-height:1.65;color:${COLOR.body};">${introHtml}</div>` : ''}
                    <div style="font-size:15px;line-height:1.65;color:${COLOR.body};">${bodyHtml}</div>
                    ${cta ? button(cta.href, cta.label) : ''}
                  </td>
                </tr>
                <tr>
                  <td class="kh-px" style="padding:0 28px 26px 28px;">
                    <p style="margin:18px 0 0 0;font-size:13px;line-height:1.6;color:${COLOR.muted};">Questions or feedback? Write to us at <a href="mailto:${escapeHtml(config.supportEmail)}" style="color:${COLOR.primary};font-weight:700;text-decoration:underline;">${escapeHtml(config.supportEmail)}</a> — hum zaroor reply karte hain.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 14px 6px 14px;text-align:center;">
              ${footerHtml(input)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function textFooter(config: EmailConfig, options: { preferences?: boolean } = {}): string[] {
  const lines = ['', '—', 'Kahan Hai? — Dhoondhna choro, Kahan Hai se poucho!', `Support: ${config.supportEmail}`]
  if (options.preferences) lines.push(`Manage notification preferences: ${config.appUrl}/notifications`)
  lines.push(
    `Privacy Policy: ${config.appUrl}/privacy-policy`,
    `Terms of Service: ${config.appUrl}/terms-of-service`,
    `© ${new Date().getFullYear()} Kahan Hai?. All rights reserved.`,
  )
  return lines
}

function renderWelcome(data: EmailData, config: EmailConfig): RenderedEmail {
  const firstName = sanitizeHeaderText(data.firstName, 60)
  const name = firstName || 'there'
  const subject = firstName ? `${firstName}, welcome to Kahan Hai?` : 'Welcome to Kahan Hai? — your home, better organized'
  const preheader = 'Your account is ready. Save rooms, items and hiding spots — and find them in seconds.'
  const highlights = [
    'Add rooms like Kitchen, Wardrobe or Store Room.',
    'Save items with a photo, exact location and a quick note.',
    'Search or open Recent to find anything in seconds — even when the Wi-Fi is out.',
  ]

  const html = layout({
    config,
    senderEmail: config.noreplyEmail,
    subject,
    preheader,
    eyebrow: 'Welcome aboard',
    heading: `Welcome${firstName ? `, ${firstName}` : ''}!`,
    introHtml: `<p style="margin:0 0 14px 0;">Thanks for creating your Kahan Hai? account. Ghar ki har cheez ab ek jagah — organized, searchable, and always a tap away.</p>`,
    bodyHtml: `<p style="margin:0 0 10px 0;">Here&apos;s how to get the most out of it:</p>
      ${bulletList(highlights)}
      ${callout(`<strong style="color:${COLOR.ink};">Quick tip:</strong> start with the room you use most — Kitchen or Wardrobe is a great place to begin.`)}
      <p style="margin:0 0 6px 0;">Your items sync to your account, so they stay safe if you switch phones.</p>`,
    cta: { href: `${config.appUrl}/home`, label: 'Open Kahan Hai?' },
    preferencesUrl: `${config.appUrl}/notifications`,
    prefsNote: "You're receiving this because you created a Kahan Hai? account.",
  })

  const text = [
    `Hi ${name},`,
    '',
    'Thanks for creating your Kahan Hai? account. Ghar ki har cheez ab ek jagah — organized, searchable, and always a tap away.',
    '',
    "Here's how to get the most out of it:",
    ...highlights.map((item) => `- ${item}`),
    '',
    'Quick tip: start with the room you use most — Kitchen or Wardrobe is a great place to begin.',
    '',
    'Open Kahan Hai?:',
    `${config.appUrl}/home`,
    ...textFooter(config, { preferences: true }),
  ].join('\n')

  return { subject, html, text }
}

function senderEmailFor(data: EmailData, config: EmailConfig, fallback: string): string {
  const transport = data.senderTransport
  if (transport === 'team') return config.teamEmail
  if (transport === 'support') return config.supportEmail
  if (transport === 'noreply') return config.noreplyEmail
  return fallback
}

function renderLegalUpdate(kind: 'privacy_update' | 'terms_update', data: EmailData, config: EmailConfig): RenderedEmail {
  const isPrivacy = kind === 'privacy_update'
  const docName = isPrivacy ? 'Privacy Policy' : 'Terms of Service'
  const pagePath = isPrivacy ? '/privacy-policy' : '/terms-of-service'
  const version = sanitizeHeaderText(data.version, 30) || 'new'
  const summary = asText(data.summary).trim()
  const changes = asList(data.changes)
  const material = data.changeLevel === 'material'
  const testMode = data.testMode === true
  const dateLabel = isPrivacy ? 'Updated' : 'Effective'
  const dateText = formatLongDate(data.effectiveDate) || 'the effective date'
  const firstName = sanitizeHeaderText(data.firstName, 60)
  const name = firstName || 'there'
  const ctaLabel =
    sanitizeHeaderText(data.ctaLabel, 60) || (isPrivacy ? 'View Updated Privacy Policy' : `Read the updated ${docName}`)
  const ctaHref = safeHref(data.ctaUrl, config.appUrl, pagePath)
  const subjectBase = `${material ? 'Important: ' : ''}${docName} updated — Version ${version}`
  const subject = testMode ? `[Test] ${subjectBase}` : subjectBase
  const preheader = (summary || `${docName} version ${version} takes effect on ${dateText}.`).slice(0, 160)

  const bodyHtml = `
    ${
      testMode
        ? callout(
            `<strong style="color:${COLOR.ink};">Test copy only.</strong> This email was sent to an administrator for review. No users received it.`,
            'warn',
          )
        : ''
    }
    ${summary ? `<p style="margin:0 0 14px 0;">${escapeHtml(summary)}</p>` : ''}
    ${detailRows([
      { label: 'Version', valueHtml: escapeHtml(version) },
      { label: dateLabel, valueHtml: escapeHtml(dateText) },
    ])}
    ${changes.length > 0 ? `<p style="margin:0 0 10px 0;font-size:13px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:${COLOR.ink};">What changed</p>${bulletList(changes)}` : ''}
    ${
      material
        ? callout(
            `<strong style="color:${COLOR.ink};">Please review these changes carefully.</strong> By continuing to use Kahan Hai? on or after ${escapeHtml(dateText)}, you agree to the updated ${escapeHtml(docName)}. If you do not agree, you can stop using the service and delete your account.`,
            'warn',
          )
        : callout(`<strong style="color:${COLOR.ink};">No action needed.</strong> We&apos;re sharing this update to keep things transparent.`)
    }`

  const html = layout({
    config,
    senderEmail: senderEmailFor(data, config, config.supportEmail),
    subject,
    preheader,
    eyebrow: testMode ? `Test copy · Version ${version}` : `Legal update · Version ${version}`,
    heading: material ? `Important changes to our ${docName}` : `${docName} updated`,
    introHtml: `<p style="margin:0 0 14px 0;">Hi ${escapeHtml(name)},</p><p style="margin:0 0 14px 0;">We&apos;ve updated our ${escapeHtml(docName)}${isPrivacy ? ` — last updated ${escapeHtml(dateText)}` : ''}${summary ? '.' : ''}</p>`,
    bodyHtml,
    cta: { href: ctaHref, label: ctaLabel },
    preferencesUrl: `${config.appUrl}/notifications`,
    prefsNote: `You're receiving this because you have a Kahan Hai? account. You can turn ${isPrivacy ? 'privacy policy' : 'terms'} updates off in your notification preferences.`,
  })

  const text = [
    ...(testMode ? ['Test copy only — this email was sent to an administrator. No users received it.', ''] : []),
    `Hi ${name},`,
    '',
    `${docName} updated — Version ${version}`,
    `${dateLabel}: ${dateText}`,
    '',
    summary,
    ...(changes.length > 0 ? ['', 'What changed:', ...changes.map((item) => `- ${item}`)] : []),
    '',
    material
      ? `Please review these changes carefully. By continuing to use Kahan Hai? on or after ${dateText}, you agree to the updated ${docName}.`
      : 'No action needed. We are sharing this update to keep things transparent.',
    '',
    `${ctaLabel}:`,
    ctaHref,
    ...textFooter(config, { preferences: true }),
  ].join('\n')

  return { subject, html, text }
}

function renderAnnouncement(data: EmailData, config: EmailConfig): RenderedEmail {
  const title = sanitizeHeaderText(data.title, 140) || 'News from Kahan Hai?'
  const summary = asText(data.summary).trim()
  const body = asText(data.body).trim()
  const highlights = asList(data.highlights)
  const firstName = sanitizeHeaderText(data.firstName, 60)
  const name = firstName || 'there'
  const ctaLabel = sanitizeHeaderText(data.ctaLabel, 40)
  const ctaHref = data.ctaUrl ? safeHref(data.ctaUrl, config.appUrl, '/home') : `${config.appUrl}/home`
  const testMode = data.testMode === true
  const subject = testMode ? `[Test] ${title}` : title
  const preheader = (summary || title).slice(0, 160)

  const bodyHtml = `
    ${
      testMode
        ? callout(
            `<strong style="color:${COLOR.ink};">Test copy only.</strong> This email was sent to an administrator for review. No users received it.`,
            'warn',
          )
        : ''
    }
    ${body ? paragraphs(body) : ''}
    ${highlights.length > 0 ? `<p style="margin:4px 0 10px 0;font-size:13px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:${COLOR.ink};">Highlights</p>${bulletList(highlights)}` : ''}
    <p style="margin:0 0 4px 0;">Thanks for using Kahan Hai? — ghar ki har cheez, ek jagah.</p>`

  const html = layout({
    config,
    senderEmail: senderEmailFor(data, config, config.noreplyEmail),
    subject,
    preheader,
    eyebrow: testMode ? 'Test copy' : "What's new",
    heading: title,
    introHtml: `<p style="margin:0 0 14px 0;">Hi ${escapeHtml(name)},</p>${summary ? `<p style="margin:0 0 14px 0;">${escapeHtml(summary)}</p>` : ''}`,
    bodyHtml,
    cta: { href: ctaHref, label: ctaLabel || 'Open Kahan Hai?' },
    preferencesUrl: `${config.appUrl}/notifications`,
    prefsNote: "You're receiving this because you turned on product updates for Kahan Hai?.",
  })

  const text = [
    ...(testMode ? ['Test copy only — this email was sent to an administrator. No users received it.', ''] : []),
    `Hi ${name},`,
    '',
    title,
    '',
    summary,
    ...(body ? ['', body] : []),
    ...(highlights.length > 0 ? ['', 'Highlights:', ...highlights.map((item) => `- ${item}`)] : []),
    '',
    `${ctaLabel || 'Open Kahan Hai?'}:`,
    ctaHref,
    ...textFooter(config, { preferences: true }),
  ].join('\n')

  return { subject, html, text }
}

function categoryLabel(value: unknown): string {
  const key = sanitizeHeaderText(value, 40) as SupportCategory
  return SUPPORT_CATEGORY_LABELS[key] ?? SUPPORT_CATEGORY_LABELS.general
}

function renderSupportNotification(data: EmailData, config: EmailConfig): RenderedEmail {
  const referenceId = sanitizeHeaderText(data.referenceId, 40)
  const name = sanitizeHeaderText(data.name, 80) || 'Kahan Hai? user'
  const email = sanitizeHeaderText(data.email, 254)
  const subjectLine = sanitizeHeaderText(data.subject, 160) || '(no subject)'
  const category = categoryLabel(data.category)
  const message = asText(data.message).trim()
  const userId = sanitizeHeaderText(data.userId, 60)
  const subject = `[Support · ${category}] ${subjectLine} — ${referenceId}`
  const preheader = `${name}: ${subjectLine} (${referenceId})`
  const canReply = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  const rows: Array<{ label: string; valueHtml: string }> = [
    { label: 'Reference', valueHtml: `<strong>${escapeHtml(referenceId)}</strong>` },
    { label: 'From', valueHtml: escapeHtml(name) },
    {
      label: 'Email',
      valueHtml: canReply
        ? `<a href="mailto:${escapeHtml(email)}" style="color:${COLOR.primary};text-decoration:underline;">${escapeHtml(email)}</a>`
        : escapeHtml(email),
    },
    { label: 'Category', valueHtml: escapeHtml(category) },
    { label: 'Account', valueHtml: userId ? `Signed-in user · ${escapeHtml(userId)}` : 'Guest (not signed in)' },
    { label: 'Received', valueHtml: escapeHtml(formatTimestamp(data.createdAt)) },
  ]

  const bodyHtml = `
    ${detailRows(rows)}
    <p style="margin:0 0 8px 0;font-size:13px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:${COLOR.ink};">Message</p>
    ${callout(`<div style="white-space:pre-wrap;word-break:break-word;">${escapeHtml(message)}</div>`)}
    <p style="margin:0 0 4px 0;">Replying to this email goes straight to ${escapeHtml(name)}${canReply ? ` (${escapeHtml(email)})` : ''}.</p>`

  const html = layout({
    config,
    senderEmail: config.supportEmail,
    subject,
    preheader,
    eyebrow: 'Contact form',
    heading: 'New support request',
    bodyHtml,
    cta: canReply
      ? {
          href: `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Re: [${referenceId}] ${subjectLine}`)}`,
          label: `Reply to ${name}`,
        }
      : undefined,
    internal: true,
  })

  const text = [
    'New support request',
    '',
    `Reference: ${referenceId}`,
    `From: ${name} <${email}>`,
    `Category: ${category}`,
    `Account: ${userId ? `Signed-in user (${userId})` : 'Guest (not signed in)'}`,
    `Received: ${formatTimestamp(data.createdAt)}`,
    '',
    'Message:',
    message,
    '',
    'Reply to this email to respond directly to the user.',
  ].join('\n')

  return { subject, html, text }
}

function renderSupportAcknowledgement(data: EmailData, config: EmailConfig): RenderedEmail {
  const referenceId = sanitizeHeaderText(data.referenceId, 40)
  const rawName = sanitizeHeaderText(data.name, 80)
  const firstName = sanitizeHeaderText(rawName.split(' ')[0] || 'there', 60) || 'there'
  const subjectLine = sanitizeHeaderText(data.subject, 160) || '(no subject)'
  const category = categoryLabel(data.category)
  const message = asText(data.message).trim()
  const subject = `We received your message — ${referenceId}`
  const preheader = `Reference ${referenceId}. Our support team will reply to you by email.`

  const bodyHtml = `
    ${detailRows([
      { label: 'Reference', valueHtml: `<strong style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">${escapeHtml(referenceId)}</strong>` },
      { label: 'Subject', valueHtml: escapeHtml(subjectLine) },
      { label: 'Category', valueHtml: escapeHtml(category) },
    ])}
    <p style="margin:0 0 8px 0;font-size:13px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;color:${COLOR.ink};">Your message</p>
    ${callout(`<div style="white-space:pre-wrap;word-break:break-word;">${escapeHtml(message)}</div>`)}
    ${callout(`<strong style="color:${COLOR.ink};">Need to add something?</strong> Just reply to this email — it reaches our support inbox and stays linked to reference ${escapeHtml(referenceId)}.`)}`

  const html = layout({
    config,
    senderEmail: config.supportEmail,
    subject,
    preheader,
    eyebrow: 'Message received',
    heading: `Thanks, ${firstName} — we&apos;ve got your message`,
    introHtml: `<p style="margin:0 0 14px 0;">Hi ${escapeHtml(firstName)},</p><p style="margin:0 0 14px 0;">Thanks for contacting Kahan Hai? Support. Your message is with our team, and we&apos;ll reply by email — usually within 1–2 business days.</p>`,
    bodyHtml,
    cta: { href: `${config.appUrl}/home`, label: 'Back to Kahan Hai?' },
  })

  const text = [
    `Hi ${firstName},`,
    '',
    "Thanks for contacting Kahan Hai? Support. Your message is with our team, and we'll reply by email — usually within 1–2 business days.",
    '',
    `Reference: ${referenceId}`,
    `Subject: ${subjectLine}`,
    `Category: ${category}`,
    '',
    'Your message:',
    message,
    '',
    `Need to add something? Reply to this email and it stays linked to reference ${referenceId}.`,
    '',
    'Back to Kahan Hai?:',
    `${config.appUrl}/home`,
    ...textFooter(config),
  ].join('\n')

  return { subject, html, text }
}

function renderTest(data: EmailData, config: EmailConfig): RenderedEmail {
  const transport: TransportName =
    data.transport === 'support' ? 'support' : data.transport === 'team' ? 'team' : 'noreply'
  const label = transport === 'support' ? 'Support' : transport === 'team' ? 'Team Kahan Hai?' : 'No-reply'
  const senderEmail =
    transport === 'support' ? config.supportEmail : transport === 'team' ? config.teamEmail : config.noreplyEmail
  const recipient = sanitizeHeaderText(data.recipient, 254)
  const requestedBy = sanitizeHeaderText(data.requestedBy, 254)
  const firstName = sanitizeHeaderText(data.firstName, 60)
  const sentAt = formatTimestamp(data.sentAt)
  const subject = `SMTP test — ${label} account (${senderEmail})`
  const preheader = 'Test email sent from the Kahan Hai? admin console.'

  const bodyHtml = `
    ${detailRows([
      { label: 'Transport', valueHtml: escapeHtml(`${label} account`) },
      { label: 'From', valueHtml: escapeHtml(senderEmail) },
      { label: 'To', valueHtml: escapeHtml(recipient) },
      { label: 'Requested by', valueHtml: escapeHtml(requestedBy) },
      { label: 'Sent', valueHtml: escapeHtml(sentAt) },
    ])}
    <p style="margin:0 0 4px 0;">If you&apos;re reading this, the Gmail app password and sender setup for the ${escapeHtml(label.toLowerCase())} account are working.</p>`

  const html = layout({
    config,
    senderEmail,
    subject,
    preheader,
    eyebrow: 'Admin test',
    heading: `${label} email is working`,
    introHtml: `${firstName ? `<p style="margin:0 0 14px 0;">Hi ${escapeHtml(firstName)},</p>` : ''}<p style="margin:0 0 14px 0;">This test email was sent from <strong>${escapeHtml(senderEmail)}</strong> to confirm delivery through the ${escapeHtml(label.toLowerCase())} account.</p>`,
    bodyHtml,
  })

  const text = [
    `${label} email is working`,
    '',
    ...(firstName ? [`Hi ${firstName},`, ''] : []),
    `This test email was sent from ${senderEmail} to ${recipient} at ${sentAt}.`,
    `Requested by: ${requestedBy}`,
    '',
    'If you received this, the Gmail app password and sender setup for this account are working.',
    ...textFooter(config),
  ].join('\n')

  return { subject, html, text }
}

function renderAuthLinkExpiry(expiresInMinutes: unknown, fallbackMinutes: number): string {
  const minutes = typeof expiresInMinutes === 'number' && expiresInMinutes > 0 ? expiresInMinutes : fallbackMinutes
  if (minutes >= 120 && minutes % 60 === 0) {
    const hours = minutes / 60
    return `${hours} ${hours === 1 ? 'hour' : 'hours'}`
  }
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`
}

function renderPasswordReset(data: EmailData, config: EmailConfig): RenderedEmail {
  const firstName = sanitizeHeaderText(data.firstName, 60)
  const name = firstName || 'there'
  const expiresLabel = renderAuthLinkExpiry(data.expiresInMinutes, 30)
  const digits = String(data.verificationCode ?? '').replace(/\D/g, '').slice(0, 6)
  const verificationCode = digits.length === 6 ? digits : ''
  const displayCode = verificationCode ? `${verificationCode.slice(0, 3)} ${verificationCode.slice(3)}` : ''
  const resetPageUrl = `${config.appUrl}/auth/open-reset-password`
  const subject = 'Your Kahan Hai? password reset code'
  const preheader = `Enter this single-use 6-digit code within ${expiresLabel} to choose a new password.`

  const codeBlock = verificationCode
    ? callout(
        `<div style="text-align:center;padding:4px 0;">
          <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${COLOR.muted};">Verification code</div>
          <div style="margin-top:8px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:32px;font-weight:800;letter-spacing:6px;color:${COLOR.ink};">${escapeHtml(displayCode)}</div>
        </div>`,
      )
    : callout(
        `<strong style="color:${COLOR.ink};">Your verification code was not included in this email copy.</strong> Open the reset page and request a fresh code to continue.`,
        'warn',
      )

  const bodyHtml = `
    <p style="margin:0 0 14px 0;">We received a request to reset the password for your Kahan Hai? account. Enter the 6-digit verification code below on the reset page to choose a new one.</p>
    ${codeBlock}
    ${detailRows([
      { label: 'Expires', valueHtml: escapeHtml(`${expiresLabel} from now`) },
      { label: 'Single use', valueHtml: 'The code stops working after it is used once.' },
    ])}
    ${callout(`<strong style="color:${COLOR.ink};">Didn&apos;t request this?</strong> You can safely ignore this email — your password will stay the same. If these keep arriving, write to ${escapeHtml(config.supportEmail)}.`)}`

  const html = layout({
    config,
    senderEmail: config.noreplyEmail,
    subject,
    preheader,
    eyebrow: 'Password reset',
    heading: 'Your password reset code',
    introHtml: `<p style="margin:0 0 14px 0;">Hi ${escapeHtml(name)},</p>`,
    bodyHtml,
    cta: { href: resetPageUrl, label: 'Enter your code' },
  })

  const text = [
    'Your Kahan Hai? password reset code',
    '',
    `Hi ${name},`,
    '',
    ...(verificationCode
      ? [`We received a request to reset the password for your Kahan Hai? account. Your 6-digit verification code is:`, '', `    ${displayCode}`, '']
      : ['We received a request to reset the password for your Kahan Hai? account. Request a fresh code from the reset page.', '']),
    `Enter it at ${resetPageUrl} within ${expiresLabel} to choose a new password.`,
    '',
    "The code stops working after it is used once. If you didn't request this, you can safely ignore this email and your password will stay the same.",
    ...textFooter(config),
  ].join('\n')

  return { subject, html, text }
}

function renderEmailVerification(data: EmailData, config: EmailConfig): RenderedEmail {
  const firstName = sanitizeHeaderText(data.firstName, 60)
  const name = firstName || 'there'
  const expiresLabel = renderAuthLinkExpiry(data.expiresInMinutes, 24 * 60)
  const actionUrl = safeHref(data.actionUrl, config.appUrl, '/auth/sign-up')
  const subject = 'Confirm your email to finish your Kahan Hai? sign-up'
  const preheader = `One quick step to activate your account. This link expires in ${expiresLabel}.`

  const bodyHtml = `
    <p style="margin:0 0 14px 0;">Thanks for signing up for Kahan Hai?. Confirm this email address to activate your account and start saving where all your cheezein are kept.</p>
    ${detailRows([{ label: 'Expires', valueHtml: escapeHtml(`${expiresLabel} after this email was sent`) }])}
    ${callout(`<strong style="color:${COLOR.ink};">This link can only be used once.</strong> If it expires, you can request a fresh confirmation email from the sign-up page. Didn&apos;t create an account? You can safely ignore this email — nothing will be activated.`)}`

  const html = layout({
    config,
    senderEmail: config.noreplyEmail,
    subject,
    preheader,
    eyebrow: 'Confirm your email',
    heading: firstName ? `Welcome, ${firstName} — one last step` : 'Welcome — one last step',
    introHtml: `<p style="margin:0 0 14px 0;">Hi ${escapeHtml(name)},</p>`,
    bodyHtml,
    cta: { href: actionUrl, label: 'Confirm my email' },
  })

  const text = [
    'Confirm your email',
    '',
    `Hi ${name},`,
    '',
    'Thanks for signing up for Kahan Hai?. Open this link to confirm your email address and activate your account:',
    actionUrl,
    '',
    `This link expires in ${expiresLabel} and can only be used once. If you didn't create an account, you can safely ignore this email.`,
    ...textFooter(config),
  ].join('\n')

  return { subject, html, text }
}

function renderFallback(data: EmailData, config: EmailConfig): RenderedEmail {
  const subject = sanitizeHeaderText(data.subject, 140) || 'A notification from Kahan Hai?'
  const summary = asText(data.summary).trim() || 'You have a new notification from Kahan Hai?.'
  const html = layout({
    config,
    senderEmail: config.noreplyEmail,
    subject,
    preheader: summary,
    heading: subject,
    bodyHtml: `<p style="margin:0 0 14px 0;">${escapeHtml(summary)}</p>`,
    cta: { href: `${config.appUrl}/home`, label: 'Open Kahan Hai?' },
  })
  const text = [subject, '', summary, '', `${config.appUrl}/home`, ...textFooter(config)].join('\n')
  return { subject, html, text }
}

export function renderEmail(kind: EmailKind, data: EmailData, config: EmailConfig): RenderedEmail {
  switch (kind) {
    case 'welcome':
      return renderWelcome(data, config)
    case 'privacy_update':
      return renderLegalUpdate('privacy_update', data, config)
    case 'terms_update':
      return renderLegalUpdate('terms_update', data, config)
    case 'announcement':
      return renderAnnouncement(data, config)
    case 'support_notification':
      return renderSupportNotification(data, config)
    case 'support_acknowledgement':
      return renderSupportAcknowledgement(data, config)
    case 'password_reset':
      return renderPasswordReset(data, config)
    case 'email_verification':
      return renderEmailVerification(data, config)
    case 'test':
      return renderTest(data, config)
    default:
      return renderFallback(data, config)
  }
}

export function getTransportForKind(kind: EmailKind, data: EmailData): TransportName {
  if (kind === 'support_notification' || kind === 'support_acknowledgement') return 'support'
  if (kind === 'privacy_update' || kind === 'terms_update') return 'support'
  if (kind === 'announcement') return 'team'
  if (kind === 'test') {
    if (data.transport === 'support') return 'support'
    if (data.transport === 'team') return 'team'
    return 'noreply'
  }
  return 'noreply'
}

export function buildPreviewData(kind: EmailKind): EmailData {
  const today = new Date().toISOString().slice(0, 10)
  switch (kind) {
    case 'welcome':
      return { firstName: 'Ali' }
    case 'privacy_update':
      return {
        firstName: 'Ali',
        version: PRIVACY_POLICY_UPDATE.version,
        title: PRIVACY_POLICY_UPDATE.title,
        summary: PRIVACY_POLICY_UPDATE.summary,
        changes: [...PRIVACY_POLICY_UPDATE.changes],
        changeLevel: PRIVACY_POLICY_UPDATE.changeLevel,
        effectiveDate: PRIVACY_POLICY_UPDATE.effectiveDate,
        ctaLabel: PRIVACY_POLICY_UPDATE.ctaLabel,
        ctaUrl: PRIVACY_POLICY_UPDATE.ctaUrl,
      }
    case 'terms_update':
      return {
        firstName: 'Ali',
        version: '1.2',
        summary: 'We clarified acceptable use of Kahan Hai? and added details about email notifications.',
        changes: ['Clarified that support replies are sent by email.', 'Added a short section about notification preferences.'],
        changeLevel: 'routine',
        effectiveDate: today,
      }
    case 'announcement':
      return {
        firstName: 'Ali',
        title: 'Faster search and smarter room labels',
        summary: 'A quick look at what is new in Kahan Hai? this month.',
        body: 'Search now understands partial words, so typing "charg" finds your charger even if the item is called "Phone charger — bedside".\n\nWe also added cleaner room suggestions when you create a new room.',
        highlights: ['Partial-word search across items and rooms.', 'Better room name suggestions.', 'Faster photo thumbnails on slow connections.'],
        ctaLabel: 'Try the new search',
        ctaUrl: '/search',
      }
    case 'support_notification':
      return {
        referenceId: 'KH-20261222-AB12CD',
        name: 'Ali Raza',
        email: 'ali@example.com',
        subject: 'Cannot see my items after logging in on a new phone',
        category: 'account',
        message:
          'Assalam-o-Alaikum,\n\nI added about 40 items on my old phone. Today I logged in on a new phone and the dashboard is empty.\n\nCan you help me get them back?',
        userId: '8f1c1c2e-3f4a-4c2b-9d6a-1234567890ab',
        createdAt: new Date().toISOString(),
      }
    case 'support_acknowledgement':
      return {
        referenceId: 'KH-20261222-AB12CD',
        name: 'Ali Raza',
        subject: 'Cannot see my items after logging in on a new phone',
        category: 'account',
        message:
          'Assalam-o-Alaikum,\n\nI added about 40 items on my old phone. Today I logged in on a new phone and the dashboard is empty.\n\nCan you help me get them back?',
      }
    case 'password_reset':
      return {
        firstName: 'Ali',
        verificationCode: '482913',
        expiresInMinutes: 30,
      }
    case 'email_verification':
      return {
        firstName: 'Ali',
        actionUrl: '/auth/verify-email?token=preview-token',
        expiresInMinutes: 24 * 60,
      }
    case 'test':
      return {
        transport: 'noreply',
        recipient: 'you@example.com',
        requestedBy: 'admin@example.com',
        sentAt: new Date().toISOString(),
      }
    default:
      return {}
  }
}
