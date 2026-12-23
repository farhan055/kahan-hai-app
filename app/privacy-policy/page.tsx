import { publicPageMetadata } from '@/lib/seo'
import {
  Baby,
  BookOpen,
  Camera,
  ClipboardList,
  Mail,
  RefreshCw,
  Server,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
  UserRound,
} from 'lucide-react'
import { LegalPage, type LegalSection } from '@/components/legal/legal-page'

export const metadata = publicPageMetadata(
  'Privacy Policy',
  'How Kahan Hai? handles guest data stored on your device and registered-user information stored through Supabase.',
  '/privacy-policy',
)

const UPDATED = '22 December 2026'

const SECTIONS: LegalSection[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    icon: BookOpen,
    body: (
      <>
        <p>
          Kahan Hai? is a household item finder. You save what an item is, where it is kept and, optionally, a photo
          of it, so you can search for it later. This Privacy Policy explains what information Kahan Hai? handles when
          you use the web app or its installable progressive web app (PWA), and how that information is stored.
        </p>
        <p>
          By using Kahan Hai?, you acknowledge the practices described here. If you do not agree with this policy,
          please do not use the app.
        </p>
      </>
    ),
  },
  {
    id: 'information-we-collect',
    title: 'Information we collect',
    icon: ClipboardList,
    body: (
      <>
        <p>We aim to handle only what the app needs to work. Depending on how you use Kahan Hai?, this includes:</p>
        <ul>
          <li>
            <strong>Account details (registered users):</strong> first name, last name, email address and password.
            Passwords are sent directly to Supabase Auth, which stores them in hashed form; Kahan Hai? does not keep a
            readable copy of your password.
          </li>
          <li>
            <strong>Item details you enter:</strong> item name, category, room, storage location, exact storage
            location, notes, favourite status, an optional photo, and creation and update timestamps.
          </li>
          <li>
            <strong>Names you create:</strong> custom categories, rooms and storage locations.
          </li>
          <li>
            <strong>Technical data needed to run the service:</strong> session cookies used by Supabase Auth, local
            device storage, and basic request information (such as IP address, browser type and timestamps) that our
            hosting and infrastructure providers process to deliver and protect the service.
          </li>
          <li>
            <strong>Aggregated usage analytics:</strong> in production, Vercel Analytics may collect aggregated
            page-view information. We do not use it to build advertising profiles.
          </li>
        </ul>
        <p>
          We do not ask for your postal address, phone number, payment details or government identifiers. Please avoid
          typing sensitive information into notes or photographing documents unless you are comfortable storing them in
          Kahan Hai?.
        </p>
      </>
    ),
  },
  {
    id: 'guest-mode',
    title: 'Guest mode and local device storage',
    icon: Smartphone,
    body: (
      <>
        <p>
          Guest mode lets you use Kahan Hai? without an account. When you choose “Continue without an account”:
        </p>
        <ul>
          <li>
            Your items, photos and custom categories, rooms and locations are stored only in this browser using
            IndexedDB (database name <strong>kahan-hai-guest</strong>). They are not sent to Kahan Hai? servers or to
            Supabase.
          </li>
          <li>
            A small cookie (<strong>kh_guest</strong>) and a localStorage flag remember that guest mode is switched
            on. Display preferences (confirm before delete, show photos) are kept in localStorage under{' '}
            <strong>kh_prefs</strong>.
          </li>
          <li>
            Guest data lives on one browser on one device. It does not sync to other devices, and we cannot see,
            recover or restore it.
          </li>
          <li>
            Clearing this site&apos;s browser data, using private browsing, or resetting or losing your device removes
            guest items and photos permanently. Export a backup from Settings first if you want a copy.
          </li>
          <li>
            If you later log in or create an account, your guest data stays separate until you choose “Move guest items
            to my account” in Settings. Duplicates are skipped and the guest copy on the device is cleared once the
            move finishes.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'registered-users',
    title: 'Registered user information',
    icon: UserRound,
    body: (
      <>
        <p>
          When you register, authentication is provided by Supabase Auth. Your account is identified by your email
          address, and the first and last names you provide are saved to your profile so the app can greet you and
          show your initials. If Sign in with Google is offered and you choose it, Google shares your name, email
          address and profile photo with Supabase Auth, and we store your name and email address to create and
          identify your account. We never receive your Google password.
        </p>
        <p>
          Your items, categories, rooms, storage locations and profile are stored in Supabase&apos;s hosted Postgres
          database and associated with your user account. Requests are made using your authenticated session, and
          Supabase Row Level Security policies restrict every row to the user who owns it. A per-account copy is also
          cached in your browser&apos;s IndexedDB (database names begin with <strong>kahan-hai-user-</strong>) so the
          app can work offline and sync queued changes when you reconnect.
        </p>
        <p>You are responsible for keeping your password confidential and for activity under your account.</p>
      </>
    ),
  },
  {
    id: 'photographs',
    title: 'Item photographs and storage',
    icon: Camera,
    body: (
      <>
        <p>
          Photos are optional. When you pick a photo, Kahan Hai? compresses it in your browser before saving. In guest
          mode the photo stays on your device as part of your local data.
        </p>
        <p>
          For registered users, photos are uploaded to a Supabase Storage bucket called{' '}
          <strong>item-images</strong>, under a path that begins with your user ID. The item record stores only a
          reference to the file. Photos are displayed using signed URLs that expire after 24 hours and are refreshed
          when needed; a local copy may be cached on your device for offline viewing.
        </p>
        <p>
          Removing a photo or deleting an item removes the associated stored file during sync. Please only upload
          photos you have the right to use, and avoid photographing sensitive documents unless you need to.
        </p>
      </>
    ),
  },
  {
    id: 'supabase-and-infrastructure',
    title: 'Supabase and third-party infrastructure',
    icon: Server,
    body: (
      <>
        <p>Kahan Hai? relies on third-party providers to run:</p>
        <ul>
          <li>
            <strong>Supabase</strong> provides authentication, the Postgres database and file storage.
          </li>
          <li>
            <strong>Vercel</strong> hosts and serves the web application and, in production, provides aggregated
            page-view analytics.
          </li>
        </ul>
        <p>
          These providers process data on our behalf as part of delivering the service and may store it in data
          centres outside your country. Their own privacy practices also apply; you can read more in{' '}
          <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer">
            Supabase&apos;s privacy policy
          </a>{' '}
          and{' '}
          <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">
            Vercel&apos;s privacy policy
          </a>
          . If we change providers, this page will be updated.
        </p>
        <p>We do not use your information for third-party advertising.</p>
      </>
    ),
  },
  {
    id: 'how-we-use-information',
    title: 'How we use information',
    icon: ClipboardList,
    body: (
      <>
        <p>We use the information described above to:</p>
        <ul>
          <li>Provide Kahan Hai? — save, organise, search, display, favourite and back up your items.</li>
          <li>
            Sync items and photos between your device and your account, including changes queued while you were
            offline.
          </li>
          <li>Sign you in, keep your session active, and show your name and initials in the app.</li>
          <li>
            Keep the service secure and working — for example, to diagnose sync errors, prevent abuse and maintain
            reliability.
          </li>
          <li>Respond to requests about your data and meet legal obligations.</li>
        </ul>
        <p>
          We do not sell your personal information, and we do not use the contents of your item records or photos for
          advertising or to train third-party models.
        </p>
      </>
    ),
  },
  {
    id: 'data-security',
    title: 'Data security and private user records',
    icon: ShieldCheck,
    body: (
      <>
        <p>We take reasonable steps to protect your information:</p>
        <ul>
          <li>Authentication is handled by Supabase Auth, and passwords are stored in hashed form.</li>
          <li>
            Cloud data is transmitted over HTTPS, and Supabase Row Level Security policies restrict each item,
            category, room, location and profile row to the authenticated user who owns it.
          </li>
          <li>Photos in cloud storage are shared through time-limited signed URLs.</li>
          <li>Local device data is protected by your own browser and device security.</li>
        </ul>
        <p>
          However, no method of storage or transmission is completely secure. Kahan Hai? does not provide end-to-end
          encryption, and we cannot promise that data can never be accessed or lost. Use a strong, unique password and
          sign out on shared devices.
        </p>
      </>
    ),
  },
  {
    id: 'retention-and-deletion',
    title: 'Data retention and deletion',
    icon: Trash2,
    body: (
      <>
        <p>
          We keep registered-user records for as long as your account is active. In the app you can delete items,
          photos, categories, rooms and storage locations at any time. Deleting an item removes its record and its
          stored photo when sync completes.
        </p>
        <p>
          Locally cached data can be removed by clearing browser site data. Guest data stays only on your device until
          you clear it or move it into an account. Backup files exported from Settings are saved wherever you choose
          on your device and are outside our control.
        </p>
        <p>
          If you want your account and its cloud data deleted, contact us using the channel below. After we verify the
          request, we will delete the account and its associated records, except for anything we must keep to comply
          with the law or resolve a dispute.
        </p>
      </>
    ),
  },
  {
    id: 'user-rights',
    title: 'User rights',
    icon: UserCheck,
    body: (
      <>
        <p>
          Depending on where you live, you may have the right to access, correct, export or delete your personal
          information, or to object to how it is processed, and to complain to your local data-protection authority.
        </p>
        <p>
          The app already gives you tools to view and edit items, export a JSON backup (including photos) from Settings
          → Backup, delete records, and clear guest browser data. For account-level requests or anything the app does
          not cover, contact us below. We may need to verify that a request comes from the account owner before acting
          on it.
        </p>
      </>
    ),
  },
  {
    id: 'childrens-privacy',
    title: "Children's privacy",
    icon: Baby,
    body: (
      <p>
        Kahan Hai? is a general household-organisation tool and is not directed at children. We do not knowingly
        collect personal information from children under 13 (or the minimum age required in your country). If you
        believe a child has created an account, contact us and we will take steps to delete it and its data.
      </p>
    ),
  },
  {
    id: 'policy-updates',
    title: 'Policy updates',
    icon: RefreshCw,
    body: (
      <>
        <p>
          We may update this Privacy Policy as the app changes — for example, when new features or providers are added.
          The “Last updated” date at the top shows when it was last revised.
        </p>
        <p>
          For significant changes, we will take reasonable steps to let you know, such as posting a notice in the app
          or emailing registered users. Continuing to use Kahan Hai? after an update takes effect means you accept the
          updated policy.
        </p>
      </>
    ),
  },
  {
    id: 'contact',
    title: 'Contact information',
    icon: Mail,
    body: (
      <>
        <p>
          Kahan Hai? is operated by the team that publishes the app. We have not published a separate company address
          or dedicated email address on this page.
        </p>
        <p>
          For privacy questions or data requests, please use the support or contact channel listed on the app&apos;s
          store listing, or the link through which you received the app (for example, a message from its developer).
          Include the email address you registered with so we can locate your account. We will respond within a
          reasonable time.
        </p>
      </>
    ),
  },
]

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      kind="privacy"
      eyebrow="Legal · Privacy"
      title="Privacy Policy"
      description="What Kahan Hai? stores on your device in guest mode, what is saved in Supabase when you create an account, and the choices you have."
      updated={UPDATED}
      note="Guest data stays in your browser. Registered-user records and photos are stored through Supabase. Kahan Hai? does not use end-to-end encryption."
      sections={SECTIONS}
    />
  )
}
