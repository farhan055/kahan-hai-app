import { publicPageMetadata } from '@/lib/seo'
import {
  Baby,
  BellRing,
  BookOpen,
  Camera,
  ClipboardList,
  Mail,
  RefreshCw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  UserCheck,
  UserRound,
} from 'lucide-react'
import { LegalPage, type LegalSection } from '@/components/legal/legal-page'

export const metadata = publicPageMetadata(
  'Privacy Policy',
  'How Kahan Hai? handles guest data stored on your device, registered-user information stored through Supabase, camera capture, browser permissions and the emails we send.',
  '/privacy-policy',
)

const UPDATED = '26 December 2026'

const SECTIONS: LegalSection[] = [
  {
    id: 'introduction',
    title: 'Introduction',
    icon: BookOpen,
    body: (
      <>
        <p>
          Kahan Hai? is a household item finder. You save what an item is, where it is kept and, optionally, a photo
          of it, so you can search for it later. Photos can be picked from your gallery or captured with your device
          camera. This Privacy Policy explains what information Kahan Hai? handles when you use the web app or its
          installable progressive web app (PWA), which browser permissions the app can ask for, and how that
          information is stored.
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
            location, notes, favourite status, an optional photo (chosen from your gallery or captured with your
            camera), and creation and update timestamps.
          </li>
          <li>
            <strong>Names you create:</strong> custom categories, rooms and storage locations.
          </li>
          <li>
            <strong>Notification choices and email delivery records:</strong> which email categories you have switched
            on or off, and a log of the emails the service sends — recipient email address, email type, subject,
            delivery status, attempt count, error message and timestamps. The log is stored in Supabase and can only be
            read by our server and authorised administrators; it is never shown publicly.
          </li>
          <li>
            <strong>Permission status:</strong> camera and browser-alert permissions belong to your browser. On
            Android, camera and native-notification permissions belong to the installed app. Kahan Hai? checks only the
            relevant permission status so it can show the right prompt or fallback; it cannot inspect permissions for
            other apps or features.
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
          <li>
            <strong>Android advertising (when enabled):</strong> Google Mobile Ads may process device identifiers, IP
            address, diagnostics and ad interactions to deliver and measure ads and help prevent invalid activity. Ads
            are limited to browsing screens. The Google consent SDK controls whether an ad request may be made where
            consent is required, and required privacy options can be reopened in Android Settings. See the{' '}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="font-bold text-primary hover:underline">
              Google Privacy Policy
            </a>
            .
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
          Guest mode lets you use Kahan Hai? without an account. When you choose “Continue as guest”:
        </p>
        <ul>
          <li>
            Your items, photos (including photos taken with the camera), and custom categories, rooms and locations are
            stored only in this browser using IndexedDB (database name <strong>kahan-hai-guest</strong>). They are not
            sent to Kahan Hai? servers or to Supabase.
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
          Your items, categories, rooms, storage locations, profile and email notification preferences are stored in
          Supabase&apos;s hosted Postgres database and associated with your user account. Requests are made using your
          authenticated session, and Supabase Row Level Security policies restrict each row to the user who owns it.
          A per-account copy is also cached in your browser&apos;s IndexedDB (database names begin with{' '}
          <strong>kahan-hai-user-</strong>) so the app can work offline and sync queued changes when you reconnect.
        </p>
        <p>You are responsible for keeping your password confidential and for activity under your account.</p>
      </>
    ),
  },
  {
    id: 'photographs',
    title: 'Item photos, gallery uploads and camera capture',
    icon: Camera,
    body: (
      <>
        <p>
          Photos are optional. You can add one in two ways, and both use the same processing and storage described
          below:
        </p>
        <ul>
          <li>
            <strong>Choose from gallery</strong> opens your browser&apos;s own file picker. Kahan Hai? only receives
            the single photo you select; it does not get access to your photo library, folders or other files.
          </li>
          <li>
            <strong>Capture with Camera</strong> asks your browser for camera permission only when you choose it. If
            you allow access, the camera stream is shown live inside the app so you can take a photo, preview it,
            retake it or cancel. Kahan Hai? requests video only — never microphone audio — and the camera stops as soon
            as you close the capture window or confirm a photo. Nothing is recorded, saved or uploaded while the live
            preview is open.
          </li>
        </ul>
        <p>
          A confirmed photo is compressed in your browser before saving. In guest mode the photo stays on your device
          as part of your local data.
        </p>
        <p>
          For registered users, photos are uploaded to a Supabase Storage bucket called{' '}
          <strong>item-images</strong>, under a path that begins with your user ID. The item record stores only a
          reference to the file. Photos are displayed using signed URLs that expire after 24 hours and are refreshed
          when needed; a local copy may be cached on your device for offline viewing.
        </p>
        <p>
          Removing a photo or deleting an item removes the associated stored file during sync. Please only upload or
          capture photos you have the right to use, and avoid photographing sensitive documents unless you need to.
        </p>
      </>
    ),
  },
  {
    id: 'permissions',
    title: 'Device and browser permissions',
    icon: SlidersHorizontal,
    body: (
      <>
        <p>
          Kahan Hai? asks for a browser permission only at the moment you use the feature that needs it. It never
          requests camera or notification permission when the app loads.
        </p>
        <ul>
          <li>
            <strong>Camera:</strong> requested only when you tap Capture with Camera. If you deny permission or close
            the prompt, the app explains what happened and you can still add a photo with Choose from gallery. You can
            change or revoke camera access at any time in your browser&apos;s site settings.
          </li>
          <li>
            <strong>Photos and files:</strong> handled by your browser&apos;s native file picker. The app does not
            request a separate permission to read your photo library or device storage.
          </li>
          <li>
            <strong>Notifications:</strong> never requested automatically. The app asks only if you press “Turn on
            browser alerts” on the Notifications page. If you allow it, your browser records the permission and the app
            shows a confirmation alert; if you deny or dismiss the prompt, the app tells you how to allow alerts later
            and email notifications keep working. If your browser or device does not support browser alerts, or the
            page is not on a secure connection, the app says alerts are unavailable on that device.
          </li>
          <li>
            <strong>Microphone, location, contacts and other permissions:</strong> not requested or used by Kahan Hai?.
          </li>
        </ul>
        <p>
          Camera and notification permissions are held by your browser and device, not by Kahan Hai?. You can review
          or revoke them at any time in your browser&apos;s site settings. Revoking camera access does not delete
          photos that were already saved, and changing a permission does not affect items you have already stored.
        </p>
      </>
    ),
  },
  {
    id: 'emails-and-notifications',
    title: 'Emails and notifications',
    icon: BellRing,
    body: (
      <>
        <p>
          Kahan Hai? uses Google&apos;s Gmail SMTP service to deliver emails from three official sender accounts. Each
          account is used for a specific kind of communication:
        </p>
        <ul>
          <li>
            <strong>Team Kahan Hai?</strong> — <strong>team.kahanhai@gmail.com</strong>: product announcements, product
            launches, feature announcements and important product updates.
          </li>
          <li>
            <strong>No-reply</strong> — <strong>kahanhai.noreply@gmail.com</strong>: welcome emails, account-related
            emails, automated notifications and password-related emails.
          </li>
          <li>
            <strong>Support</strong> — <strong>kahanhai.support@gmail.com</strong>: support replies, contact
            notifications, account security communications and Privacy Policy / Terms of Service updates.
          </li>
        </ul>
        <p>The emails we send, and which sender account sends them, are:</p>
        <ul>
          <li>
            <strong>Account emails (No-reply):</strong> a welcome message when you create an account, an email
            confirmation link if verification is needed, and the password reset verification code when you request
            one. These are always sent because they are part of running your account.
          </li>
          <li>
            <strong>Privacy Policy and Terms of Service updates (Support):</strong> sent to registered users when a
            new version is published, unless you switch that category off. Each email explains what changed and links
            to the updated document.
          </li>
          <li>
            <strong>Product updates (Team Kahan Hai?):</strong> occasional announcements about product launches, new
            features and important product updates, unless you switch them off.
          </li>
          <li>
            <strong>Support emails (Support):</strong> an acknowledgement when you contact support, contact
            notifications for our team, replies from our support address, and account security communications. Test
            emails are sent only to administrators.
          </li>
        </ul>
        <p>
          You can change which notification emails you receive at any time on the Notifications page. All three
          categories are on by default. When an update is published, emails are queued in safe batches, each
          registered user receives at most one copy of a given version, and delivery status and errors are recorded in
          the email log so administrators can retry failures. Your email address is never exposed publicly or shared
          for advertising.
        </p>
        <p>
          Browser alerts are separate from email. They are enabled only when you explicitly turn them on in your
          notification settings, as described in the permissions section above. At the moment the app uses that
          permission to show a confirmation alert when you turn alerts on and a test alert you request; it does not
          send marketing alerts. You can block browser alerts at any time in your browser&apos;s site settings.
        </p>
      </>
    ),
  },
  {
    id: 'supabase-and-infrastructure',
    title: 'Supabase, Google and other infrastructure',
    icon: Server,
    body: (
      <>
        <p>Kahan Hai? relies on third-party providers to run:</p>
        <ul>
          <li>
            <strong>Supabase</strong> provides authentication, the Postgres database and file storage.
          </li>
          <li>
            <strong>Google</strong> provides Gmail SMTP delivery for our Team Kahan Hai?, no-reply and support sender
            accounts, and Sign in with Google when you choose it.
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
          </a>
          ,{' '}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            Google&apos;s privacy policy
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
            Send the emails you request or have not switched off — confirmations, password resets, support replies,
            and Privacy Policy, Terms or product updates — and record whether each email was delivered.
          </li>
          <li>
            Keep the service secure and working — for example, to diagnose sync or delivery errors, prevent abuse and
            maintain reliability.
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
            category, room, location, profile and notification-preference row to the authenticated user who owns it.
          </li>
          <li>Photos in cloud storage are shared through time-limited signed URLs.</li>
          <li>
            Live camera streams stay on your device, are never uploaded, and stop when you close the capture window.
          </li>
          <li>
            Email delivery logs are kept in Supabase with Row Level Security enabled and no public access policies, so
            they can only be read by the server and the authenticated admin console — never by other users.
          </li>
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
          Email delivery records are kept while needed to avoid duplicate sends and to troubleshoot delivery. Your
          notification preferences are deleted with your account, and delivery logs linked to your account are removed
          at the same time except for anything we must keep to comply with the law or resolve a dispute. Camera and
          notification permissions stay in your browser until you change them; deleting your account does not revoke
          them.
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
          → Backup, delete records, clear guest browser data, switch notification emails on or off on the Notifications
          page, and control camera or notification permissions in your browser settings. For account-level requests or
          anything the app does not cover, contact us below. We may need to verify that a request comes from the
          account owner before acting on it.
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
          We may update this Privacy Policy as the app changes — for example, when new features, browser permissions
          or providers are added. The “Last updated” date at the top shows when it was last revised. This version was
          updated on 26 December 2026 to clarify our three official email sender accounts and which communications
          each one is used for.
        </p>
        <p>
          For significant changes, we prepare a notification email to registered users who have Privacy Policy updates
          switched on that explains what changed and links to this page. Those emails are queued only when an
          administrator publishes the update, and continuing to use Kahan Hai? after an update takes effect means you
          accept the updated policy. You can manage Privacy Policy update emails on the Notifications page.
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
          Kahan Hai? is operated by the team that publishes the app. For privacy questions, data requests or support,
          email our Support account at <strong>kahanhai.support@gmail.com</strong>.
        </p>
        <p>
          Include the email address you registered with so we can locate your account. We will respond within a
          reasonable time. Team Kahan Hai? (team.kahanhai@gmail.com) and No-reply (kahanhai.noreply@gmail.com) are
          used for the communications described in the Emails and notifications section above.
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
      description="What Kahan Hai? stores on your device in guest mode and in Supabase when you create an account, how camera access and uploaded photos work, which browser permissions the app can ask for, and the emails we send."
      updated={UPDATED}
      note="Camera access is requested only when you choose Capture with Camera. Guest data stays in your browser. Registered-user records and photos are stored through Supabase, and Kahan Hai? does not use end-to-end encryption."
      sections={SECTIONS}
    />
  )
}
