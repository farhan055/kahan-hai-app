import { publicPageMetadata } from '@/lib/seo'
import {
  Ban,
  Camera,
  ClipboardCheck,
  Cloud,
  DatabaseBackup,
  House,
  Mail,
  RefreshCw,
  Scale,
  ScrollText,
  Smartphone,
  UserCheck,
  UserRound,
  UserX,
} from 'lucide-react'
import { LegalPage, type LegalSection } from '@/components/legal/legal-page'

export const metadata = publicPageMetadata(
  'Terms of Service',
  'The terms that apply when you use Kahan Hai?, including accounts, guest mode, photos, backups and service availability.',
  '/terms-of-service',
)

const UPDATED = '22 December 2026'

const SECTIONS: LegalSection[] = [
  {
    id: 'acceptance',
    title: 'Acceptance of terms',
    icon: ScrollText,
    body: (
      <>
        <p>
          These Terms of Service govern your use of Kahan Hai? (the “app”), including its web version and installable
          progressive web app. By accessing or using the app, you agree to these terms and to our{' '}
          <a href="/privacy-policy">Privacy Policy</a>.
        </p>
        <p>
          If you do not agree, please do not use the app. If you use Kahan Hai? on behalf of an organisation, you
          confirm that you have authority to accept these terms for it.
        </p>
      </>
    ),
  },
  {
    id: 'description',
    title: 'Description of Kahan Hai?',
    icon: House,
    body: (
      <>
        <p>
          Kahan Hai? is a household-organisation tool that helps you remember where you keep your things. You can
          store an item name, category, room, storage location, exact spot, notes and an optional photo, then search
          your saved items later.
        </p>
        <p>
          Guest mode works in one browser on one device. Registered accounts add cloud sync through Supabase and keep a
          local cache so the app can work offline. Kahan Hai? is an organisational aid only: it does not physically
          track items, guarantee that you will find something, or replace careful safekeeping of valuables, documents,
          medicines or dangerous items.
        </p>
      </>
    ),
  },
  {
    id: 'user-accounts',
    title: 'User accounts',
    icon: UserRound,
    body: (
      <>
        <p>
          To use cloud features you create an account with your first name, last name, email address and a password.
          Other sign-in methods will only be offered if they are enabled in the app; sign-in with Google is currently
          shown as “Coming soon” and is not available.
        </p>
        <p>
          You agree to provide accurate information and keep it up to date. You are responsible for keeping your
          password confidential and for all activity under your account. Do not share your account or use someone
          else&apos;s. Tell us through the contact channel below if you believe your account has been accessed without
          permission.
        </p>
      </>
    ),
  },
  {
    id: 'guest-mode',
    title: 'Guest mode',
    icon: Smartphone,
    body: (
      <>
        <p>
          Guest mode lets you use Kahan Hai? without registering. Guest data — items, photos, custom categories, rooms
          and storage locations — is stored only in your browser on that device and is not backed up to the cloud.
        </p>
        <p>
          Guest data can be lost if you clear browser data, use private browsing, reset your device or switch
          browsers, and we cannot recover it for you. Export a backup from Settings at any time if you want a copy. If
          you later create an account, you can choose to move guest items into it from Settings; duplicates are skipped
          and the guest copy on the device is cleared once the move finishes.
        </p>
      </>
    ),
  },
  {
    id: 'user-responsibilities',
    title: 'User responsibilities',
    icon: UserCheck,
    body: (
      <>
        <p>You agree to:</p>
        <ul>
          <li>Use the app only for lawful, personal or internal household purposes.</li>
          <li>Keep your device, browser and account credentials secure.</li>
          <li>Keep your own backups of anything important using the export feature.</li>
          <li>Review the information you save for accuracy.</li>
          <li>Comply with these terms, the Privacy Policy and applicable law.</li>
        </ul>
        <p>You are responsible for the content you add to Kahan Hai?.</p>
      </>
    ),
  },
  {
    id: 'accuracy',
    title: 'Accuracy of saved information',
    icon: ClipboardCheck,
    body: (
      <>
        <p>
          Search results and item details come from what you or other people using your account entered. We do not
          verify that an item exists, that a photo matches it, or that the recorded location is correct, and items can
          be moved by others.
        </p>
        <p>
          Do not rely on Kahan Hai? as the only way to find or protect critical, valuable, medical or emergency items,
          or in any situation where an incorrect location could cause harm or loss. You are responsible for what you
          store and how you use the saved information.
        </p>
      </>
    ),
  },
  {
    id: 'photographs-and-content',
    title: 'Uploaded photographs and content ownership',
    icon: Camera,
    body: (
      <>
        <p>
          You keep all rights you already have in the items, notes and photographs you add. To run the app, you give
          us a limited, non-exclusive permission to host, store, process, transmit, compress and display your content
          only as needed to provide Kahan Hai? — for example, uploading a photo to Supabase Storage and showing it back
          to you. This permission ends when the content is deleted, except for temporary copies in backups or caches
          that are overwritten in the ordinary course.
        </p>
        <p>
          You confirm that you have the right to add your content and that it does not break anyone else&apos;s rights
          or the law. Photos are compressed in your browser before upload. Registered-user photos are kept in a
          private Supabase Storage bucket and shown with time-limited signed URLs. Do not upload illegal, harmful or
          infringing material, and avoid adding sensitive documents you do not need to keep in the app.
        </p>
      </>
    ),
  },
  {
    id: 'prohibited-activities',
    title: 'Prohibited activities',
    icon: Ban,
    body: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>Break the law or encourage others to do so.</li>
          <li>
            Access another person&apos;s account, data or photographs, or try to get around authentication or storage
            permissions.
          </li>
          <li>Probe, scan, attack, overload or interfere with the app, its infrastructure or other users.</li>
          <li>Upload malware, spam, or unlawful, offensive or infringing content.</li>
          <li>Scrape, bulk-copy or resell the app or data you do not own.</li>
          <li>
            Copy, decompile or attempt to reverse-engineer the app&apos;s code, except where the law expressly permits
            it.
          </li>
          <li>Use the app in a way that disables or harms it or its third-party providers.</li>
        </ul>
        <p>
          We may remove content or restrict access if we reasonably believe these rules are being broken.
        </p>
      </>
    ),
  },
  {
    id: 'backups',
    title: 'Data backup responsibilities',
    icon: DatabaseBackup,
    body: (
      <>
        <p>
          Kahan Hai? should not be your only copy of anything important. Data can be lost in ordinary situations:
          clearing browser data, using private browsing, losing or resetting a device, outages or failures at
          third-party services, software errors, or sync conflicts. In guest mode, local browser data is the only copy.
        </p>
        <p>
          You are responsible for regularly exporting backups (Settings → Backup) and storing them somewhere safe.
          Exported backup files contain your profile, categories, rooms, locations, items and photos in JSON, and you
          are responsible for protecting those files. We are not responsible for data loss, including loss caused by
          not keeping backups.
        </p>
      </>
    ),
  },
  {
    id: 'service-availability',
    title: 'Service availability',
    icon: Cloud,
    body: (
      <>
        <p>
          Kahan Hai? is provided on an “as is” and “as available” basis. The app depends on third-party providers —
          Supabase for authentication, database and storage, and Vercel for hosting. Planned or unplanned maintenance,
          outages, network problems or provider issues may interrupt access or syncing.
        </p>
        <p>
          Offline support only covers data already cached on your device, and queued changes sync once a connection
          returns. We may add, change, suspend or discontinue features at any time. We do not guarantee any level of
          uptime, availability or error-free operation.
        </p>
      </>
    ),
  },
  {
    id: 'suspension',
    title: 'Account suspension and termination',
    icon: UserX,
    body: (
      <>
        <p>
          We may suspend or terminate access to the app or a cloud account if these terms are broken, if we believe
          there is a security or legal risk, if required by law, or if the service is discontinued. Where practical, we
          will give notice.
        </p>
        <p>
          You can stop using the app at any time. Exiting guest mode or clearing browser data removes local guest
          data, and you can ask for account deletion using the contact channel below. After an account ends, cloud
          items and photos may be deleted as described in the Privacy Policy, so export a backup first if you want to
          keep a copy.
        </p>
      </>
    ),
  },
  {
    id: 'liability',
    title: 'Limitation of liability',
    icon: Scale,
    body: (
      <>
        <p>
          To the fullest extent allowed by law, Kahan Hai? and its maintainers are not liable for indirect, incidental,
          special, consequential or punitive damages, or for loss of profits, data, photos or items, or inability to
          locate an item, arising out of or related to your use of the app.
        </p>
        <p>
          To the same extent, our total liability for all claims relating to the app is limited to the greater of the
          amount you paid us to use the app in the twelve months before the claim (Kahan Hai? is currently offered at
          no charge) or the minimum amount required by applicable law. Nothing in these terms excludes or limits
          liability or rights that cannot be excluded or limited under applicable law, including consumer rights you
          may have in your country.
        </p>
      </>
    ),
  },
  {
    id: 'changes-to-terms',
    title: 'Changes to these terms',
    icon: RefreshCw,
    body: (
      <>
        <p>
          We may revise these terms as the app evolves. When we do, we will update the “Last updated” date at the top
          of this page. For material changes, we will make reasonable efforts to notify you, for example by an in-app
          notice or an email to registered users, before or when the change takes effect.
        </p>
        <p>
          If you keep using Kahan Hai? after changes take effect, you accept the updated terms. If you do not agree,
          please stop using the app and, if you have an account, ask us to delete it.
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
          Questions about these terms can be sent through the support or contact channel listed on the app&apos;s
          store listing, or the link through which you received the app. We have not published a separate company
          address or dedicated email address on this page.
        </p>
        <p>
          If your question is about an account, please include the email address you registered with so we can locate
          it. These terms and the Privacy Policy describe how Kahan Hai? currently works and have not been prepared or
          reviewed by a lawyer.
        </p>
      </>
    ),
  },
]

export default function TermsOfServicePage() {
  return (
    <LegalPage
      kind="terms"
      eyebrow="Legal · Terms"
      title="Terms of Service"
      description="The practical rules for using Kahan Hai? — accounts, guest mode, photos, backups and what to expect from the service."
      updated={UPDATED}
      note="Kahan Hai? is an organisational aid, not a guarantee that you will find an item. Keep your own backups of anything important."
      sections={SECTIONS}
    />
  )
}
