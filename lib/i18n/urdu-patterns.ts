import { URDU_DICTIONARY } from './urdu-dictionary'

export type UrduPattern = {
  pattern: RegExp
  replace: (match: RegExpMatchArray) => string
}

const URDU_MONTHS: Record<string, string> = {
  Jan: 'جنوری',
  Feb: 'فروری',
  Mar: 'مارچ',
  Apr: 'اپریل',
  May: 'مئی',
  Jun: 'جون',
  Jul: 'جولائی',
  Aug: 'اگست',
  Sep: 'ستمبر',
  Oct: 'اکتوبر',
  Nov: 'نومبر',
  Dec: 'دسمبر',
}

const LABELS: Record<string, string> = {
  Name: 'نام',
  'First name': 'پہلا نام',
  'Last name': 'آخری نام',
  'Exact location': 'عین مقام',
  Notes: 'نوٹس',
  Message: 'پیغام',
  Subject: 'موضوع',
  Title: 'عنوان',
  Version: 'ورژن',
  Room: 'کمرہ',
  Category: 'زمرہ',
  Location: 'مقام',
  Contact: 'رابطہ',
  Body: 'متن',
  'Button label': 'بٹن کا لیبل',
  Email: 'ای میل',
  Password: 'پاس ورڈ',
}

const UNITS: Record<string, string> = {
  categories: 'زمرہ جات',
  category: 'زمرہ',
  rooms: 'کمرے',
  room: 'کمرہ',
  locations: 'مقامات',
  location: 'مقام',
}

function localizeDates(text: string): string {
  return text.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (month) => URDU_MONTHS[month] ?? month)
}

function translateAddedBits(bits: string): string {
  return bits
    .replace(/\b(\d+) categories\b/g, '$1 زمرہ جات')
    .replace(/\b(\d+) rooms\b/g, '$1 کمرے')
    .replace(/\b(\d+) locations\b/g, '$1 مقامات')
}

function labelOf(value: string): string {
  return LABELS[value] ?? value
}

function fragmentOf(value: string): string {
  const trimmed = value.trim()
  return URDU_DICTIONARY[trimmed] ?? localizeDates(trimmed)
}

function changeWord(count: string): string {
  return count === '1' ? 'تبدیلی' : 'تبدیلیاں'
}

function localizeRelative(value: string): string {
  return value
    .replace(/^Just now$/, 'ابھی ابھی')
    .replace(/^(\d+) min ago$/, '$1 منٹ پہلے')
    .replace(/^(\d+) hr ago$/, '$1 گھنٹے پہلے')
    .replace(/^(\d+) days ago$/, '$1 دن پہلے')
    .replace(
      /^(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})$/,
      (_full, day: string, month: string, year: string) => `${day} ${URDU_MONTHS[month] ?? month} ${year}`,
    )
}

function itemWord(count: string): string {
  return count === '1' ? 'آئٹم' : 'آئٹمز'
}

/** Sentences that carry live values (counts, names, dates) cannot live in the exact-match dictionary. */
export const URDU_PATTERNS: UrduPattern[] = [
  // Home dashboard & search
  {
    pattern: /^(\d[\d,]*) (?:item|items) saved · (\d+) favourites?$/,
    replace: (match) =>
      `${match[1]} ${match[1] === '1' ? 'آئٹم' : 'اشیاء'} محفوظ · ${match[2]} ${match[2] === '1' ? 'پسندیدہ' : 'پسندیدہ'}`,
  },
  {
    pattern: /^(\d[\d,]*) (?:item|items) saved$/,
    replace: (match) => `${match[1]} ${match[1] === '1' ? 'آئٹم' : 'اشیاء'} محفوظ`,
  },
  {
    pattern: /^(\d[\d,]*) (?:item|items) found$/,
    replace: (match) => `${match[1]} ${match[1] === '1' ? 'آئٹم ملا' : 'آئٹمز ملے'}`,
  },
  {
    pattern: /^(\d[\d,]*) (?:item|items) · (.+)$/,
    replace: (match) => `${match[1]} ${match[1] === '1' ? 'آئٹم' : 'اشیاء'} · ${fragmentOf(match[2])}`,
  },
  {
    pattern: /^Section (\d+)$/,
    replace: (match) => `سیکشن ${match[1]}`,
  },
  {
    pattern: /^(\d[\d,]*) (?:item|items)$/,
    replace: (match) => (match[1] === '1' ? '1 آئٹم' : `${match[1]} اشیاء`),
  },
  {
    pattern: /^No items match "(.+)"$/,
    replace: (match) => `"${match[1]}" سے کوئی چیز میل نہیں`,
  },
  {
    pattern: /^Delete "(.+)"\?$/,
    replace: (match) => `"${match[1]}" حذف کریں؟`,
  },
  {
    pattern: /^Delete delivery log record for (.+)$/,
    replace: (match) => `${match[1]} کا ڈیلیوری لاگ ریکارڈ حذف کریں`,
  },
  {
    pattern: /^Select delivery log for (.+)$/,
    replace: (match) => `${match[1]} کے لیے ڈیلیوری لاگ منتخب کریں`,
  },
  {
    pattern: /^Delete (.+)$/,
    replace: (match) => `${match[1]} حذف کریں`,
  },
  {
    pattern: /^Add (.+) to favourites$/,
    replace: (match) => `${match[1]} کو پسندیدہ میں شامل کریں`,
  },
  {
    pattern: /^Remove (.+) from favourites$/,
    replace: (match) => `${match[1]} کو پسندیدہ سے ہٹائیں`,
  },
  {
    pattern: /^(\d[\d,]*) (?:item|items) use this category and will move to Uncategorised\. Your items are not deleted\.$/,
    replace: (match) =>
      match[1] === '1'
        ? '1 آئٹم اس زمرے کو استعمال کرتا ہے اور غیر زمرہ بند میں منتقل ہو جائے گا۔ آپ کی اشیاء حذف نہیں ہوں گی۔'
        : `${match[1]} اشیاء اس زمرے کو استعمال کرتی ہیں اور غیر زمرہ بند میں منتقل ہو جائیں گی۔ آپ کی اشیاء حذف نہیں ہوں گی۔`,
  },
  {
    pattern: /^(\d[\d,]*) (?:item|items) use this room and will have no room set\. Your items are not deleted\.$/,
    replace: (match) =>
      match[1] === '1'
        ? '1 آئٹم یہ کمرہ استعمال کرتا ہے اور اس کا کوئی کمرہ مقرر نہیں رہے گا۔ آپ کی اشیاء حذف نہیں ہوں گی۔'
        : `${match[1]} اشیاء یہ کمرہ استعمال کرتی ہیں اور ان کا کوئی کمرہ مقرر نہیں رہے گا۔ آپ کی اشیاء حذف نہیں ہوں گی۔`,
  },
  {
    pattern: /^(\d[\d,]*) (?:item|items) use this location and will lose the link\. Your items are not deleted\.$/,
    replace: (match) =>
      match[1] === '1'
        ? '1 آئٹم یہ مقام استعمال کرتا ہے اور اس کا لنک ختم ہو جائے گا۔ آپ کی اشیاء حذف نہیں ہوں گی۔'
        : `${match[1]} اشیاء یہ مقام استعمال کرتی ہیں اور ان کا لنک ختم ہو جائے گا۔ آپ کی اشیاء حذف نہیں ہوں گی۔`,
  },

  // Auth, onboarding & greetings
  {
    pattern: /^Welcome back, (.+)$/,
    replace: (match) => `خوش آمدید، ${match[1]}`,
  },
  {
    pattern: /^A confirmation email is on its way to (.+)\.$/,
    replace: (match) => `${match[1]} پر تصدیقی ای میل بھیجی جا رہی ہے۔`,
  },
  {
    pattern: /^(\d+) \/ (\d+)$/,
    replace: (match) => `${match[1]} / ${match[2]}`,
  },
  {
    pattern: /^(\d+) min ago$/,
    replace: (match) => `${match[1]} منٹ پہلے`,
  },
  {
    pattern: /^(\d+) hr ago$/,
    replace: (match) => `${match[1]} گھنٹے پہلے`,
  },
  {
    pattern: /^(\d+) days ago$/,
    replace: (match) => `${match[1]} دن پہلے`,
  },
  {
    pattern: /^(.+) • (.+)$/,
    replace: (match) => `${fragmentOf(match[1])} • ${fragmentOf(match[2])}`,
  },
  {
    pattern: /^Step (\d+) of (\d+): (.+)$/,
    replace: (match) => `مرحلہ ${match[1]} از ${match[2]}: ${fragmentOf(match[3])}`,
  },
  {
    pattern: /^Step (\d+): (.+)$/,
    replace: (match) => `مرحلہ ${match[1]}: ${fragmentOf(match[2])}`,
  },

  // Form validation & saved notices
  {
    pattern: /^(.+) must be (\d+) characters or fewer\.$/,
    replace: (match) => `${labelOf(match[1])} ${match[2]} حروف یا اس سے کم ہونا چاہیے۔`,
  },
  {
    pattern: /^(.+) name is required\.$/,
    replace: (match) => `${labelOf(match[1])} کا نام درکار ہے۔`,
  },
  {
    pattern: /^(\d+)\/(\d+) characters$/,
    replace: (match) => `${match[1]}/${match[2]} حروف`,
  },
  {
    pattern: /^"(.+)" already exists — nothing new was added\.$/,
    replace: (match) => `"${match[1]}" پہلے سے موجود ہے — کچھ نیا شامل نہیں کیا گیا۔`,
  },
  {
    pattern: /^Added "(.+)"\.$/,
    replace: (match) => `"${match[1]}" شامل کر دیا گیا۔`,
  },
  {
    pattern: /^Deleted "(.+)"\.$/,
    replace: (match) => `"${match[1]}" حذف کر دیا گیا۔`,
  },
  {
    pattern: /^Added (.+)\.$/,
    replace: (match) => `شامل کیا گیا: ${translateAddedBits(match[1])}۔`,
  },
  {
    pattern: /^(\d+) categories$/,
    replace: (match) => `${match[1]} زمرہ جات`,
  },
  {
    pattern: /^(\d+) rooms$/,
    replace: (match) => `${match[1]} کمرے`,
  },
  {
    pattern: /^(\d+) locations$/,
    replace: (match) => `${match[1]} مقامات`,
  },

  // Sync, account & backup messages
  {
    pattern: /^(\d+) changes? will sync when you're back online\.$/,
    replace: (match) => `${match[1]} ${changeWord(match[1])} آن لائن آنے پر سنک ہوں گی۔`,
  },
  {
    pattern: /^(\d+) changes? (?:is|are) queued\.$/,
    replace: (match) => `${match[1]} ${changeWord(match[1])} قطار میں ${match[1] === '1' ? 'ہے' : 'ہیں'}۔`,
  },
  {
    pattern: /^(\d+) changes? (?:is|are) waiting to sync\.$/,
    replace: (match) => `${match[1]} ${changeWord(match[1])} سنک ہونے کا انتظار کر رہی ${match[1] === '1' ? 'ہے' : 'ہیں'}۔`,
  },
  {
    pattern: /^Moved (\d+) items? into your account(?: and skipped (\d+) duplicates?)?\.$/,
    replace: (match) =>
      `${match[1]} ${itemWord(match[1])} آپ کے اکاؤنٹ میں منتقل کر دیے گئے${match[2] ? ` اور ${match[2]} ڈپلیکیٹ چھوڑ دیے گئے` : ''}۔`,
  },
  {
    pattern: /^Backup downloaded with (\d+) items?(?: and (\d+) photos?)?\.$/,
    replace: (match) =>
      `بیک اپ ڈاؤن لوڈ ہو گیا: ${match[1]} ${itemWord(match[1])}${match[2] ? ` اور ${match[2]} تصاویر` : ''}۔`,
  },
  {
    pattern: /^Restored (\d+) items?(?:, skipped (\d+) duplicates?)?\.(?:\s*Added (.+)\.)?$/,
    replace: (match) =>
      `بحال کیے گئے: ${match[1]} ${itemWord(match[1])}${match[2] ? `، ${match[2]} ڈپلیکیٹ چھوڑے گئے` : ''}۔${match[3] ? ` شامل کیے گئے: ${translateAddedBits(match[3])}۔` : ''}`,
  },
  {
    pattern: /^These choices apply to (.+)\.$/,
    replace: (match) => `یہ انتخاب ${match[1]} پر لاگو ہوتے ہیں۔`,
  },

  // Dates & legal page
  {
    pattern: /^(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})$/,
    replace: (match) => `${match[1]} ${URDU_MONTHS[match[2]] ?? match[2]} ${match[3]}`,
  },
  {
    pattern: /^(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4}), (\d{2}:\d{2}) UTC$/,
    replace: (match) =>
      `${match[1]} ${URDU_MONTHS[match[2]] ?? match[2]} ${match[3]}، ${match[4]} UTC`,
  },
  {
    pattern: /^Last updated (.+)$/,
    replace: (match) => `آخری تازہ کاری: ${localizeDates(match[1])}`,
  },
  {
    pattern: /^Effective (.+) · published (.+)$/,
    replace: (match) => `نافذ العمل: ${localizeDates(match[1])} · شائع شدہ: ${localizeDates(match[2])}`,
  },
  {
    pattern: /^(\d[\d,]*) delivery log records?$/,
    replace: (match) => `${match[1]} ڈیلیوری لاگ ریکارڈز`,
  },

  // Delivery log & admin console notices
  {
    pattern: /^Queue processed: (\d+) sent, (\d+) failed\.$/,
    replace: (match) => `قطار پر کارروائی ہو گئی: ${match[1]} بھیجی گئے، ${match[2]} ناکام۔`,
  },
  {
    pattern: /^Deleted the delivery log record for (.+)\.$/,
    replace: (match) => `${match[1]} کا ڈیلیوری لاگ ریکارڈ حذف کر دیا گیا۔`,
  },
  {
    pattern: /^Deleted (\d[\d,]*) delivery log records?\.$/,
    replace: (match) => `${match[1]} ڈیلیوری لاگ ریکارڈز حذف کر دیے گئے۔`,
  },
  {
    pattern: /^Deleted (\d[\d,]*) delivery log records? matching your filters\.$/,
    replace: (match) => `آپ کے فلٹرز سے مماثل ${match[1]} ڈیلیوری لاگ ریکارڈز حذف کر دیے گئے۔`,
  },
  {
    pattern: /^Delete (\d[\d,]*) delivery log records?\?$/,
    replace: (match) => `${match[1]} ڈیلیوری لاگ ریکارڈز حذف کریں؟`,
  },
  {
    pattern: /^All (\d[\d,]*) delivery log records matching your filters are selected$/,
    replace: (match) => `آپ کے فلٹرز سے مماثل تمام ${match[1]} ڈیلیوری لاگ ریکارڈز منتخب ہیں`,
  },
  {
    pattern: /^(\d[\d,]*) selected$/,
    replace: (match) => `${match[1]} منتخب`,
  },
  {
    pattern: /^Showing (\d[\d,]*)–(\d[\d,]*) of (\d[\d,]*) matching records?$/,
    replace: (match) => `${match[3]} میں سے ${match[1]}–${match[2]} مماثل ریکارڈز دکھائے جا رہے ہیں`,
  },
  {
    pattern: /^· Emails in the log are dated (.+) \(UTC\)\.$/,
    replace: (match) => `· لاگ میں ای میلز کی تاریخ ${localizeDates(match[1])} (UTC) ہے۔`,
  },
  {
    pattern: /^All dates · emails in the log are dated (.+) \(UTC\)\.$/,
    replace: (match) => `تمام تاریخیں · لاگ میں ای میلز کی تاریخ ${localizeDates(match[1])} (UTC) ہے۔`,
  },
  {
    pattern: /^— emails in the log are dated (.+) \(UTC\)\.$/,
    replace: (match) => `— لاگ میں ای میلز کی تاریخ ${localizeDates(match[1])} (UTC) ہے۔`,
  },
  {
    pattern: /^Showing emails created (.+)$/,
    replace: (match) => `${localizeDates(match[1])} کو بنی ای میلز دکھائی جا رہی ہیں`,
  },
  {
    pattern: /^Test copy sent to (.+)\. No users were emailed\. Check that inbox \(and Spam\) before publishing\.$/,
    replace: (match) =>
      `ٹیسٹ کاپی ${match[1]} پر بھیج دی گئی۔ کسی صارف کو ای میل نہیں بھیجی گئی۔ اشاعت سے پہلے وہ ان باکس (اور اسپیم) ضرور دیکھ لیں۔`,
  },
  {
    pattern: /^Test email sent to (.+)\. Check that inbox \(and Spam\) to confirm delivery\.$/,
    replace: (match) =>
      `ٹیسٹ ای میل ${match[1]} پر بھیج دی گئی۔ ڈیلیوری کی تصدیق کے لیے وہ ان باکس (اور اسپیم) دیکھیں۔`,
  },
  {
    pattern: /^Version (.+) published\. (\d+) emails? sent automatically from (.+)\.$/,
    replace: (match) =>
      `ورژن ${match[1]} شائع ہو گیا۔ ${match[2]} ای میلز خودکار طور پر ${match[3]} سے بھیج دی گئیں۔`,
  },
  {
    pattern: /^(\d+) could not be delivered — open Delivery log to retry\.$/,
    replace: (match) => `${match[1]} ڈیلیور نہیں ہو سکیں — دوبارہ کوشش کے لیے ڈیلیوری لاگ کھولیں۔`,
  },
  {
    pattern: /^(\d+) still queued — continue from Delivery log\.$/,
    replace: (match) => `${match[1]} ابھی قطار میں ہیں — ڈیلیوری لاگ سے جاری رکھیں۔`,
  },
  {
    pattern: /^(\d+) users? skipped because notifications are off\.$/,
    replace: (match) => `${match[1]} صارفین کو چھوڑ دیا گیا کیونکہ ان کی اطلاعات بند ہیں۔`,
  },
  {
    pattern: /^(\d+) unconfirmed accounts? not emailed\.$/,
    replace: (match) => `${match[1]} غیر تصدیق شدہ اکاؤنٹس کو ای میل نہیں بھیجی گئی۔`,
  },
  {
    pattern: /^(.+) \((.+)\) is not configured yet\. Add (.+) to the project environment first\.$/,
    replace: (match) =>
      `${match[1]} (${match[2]}) ابھی سیٹ اپ نہیں ہوا۔ پہلے ${match[3]} پروجیکٹ ماحول میں شامل کریں۔`,
  },
  {
    pattern: /^Keep it to (\d+) lines or fewer\.$/,
    replace: (match) => `اسے ${match[1]} سطروں یا اس سے کم میں رکھیں۔`,
  },
  {
    pattern: /^Email preview: (.+)$/,
    replace: (match) => `ای میل پیش نظارہ: ${match[1]}`,
  },
  {
    pattern: /^Select a (.+)$/,
    replace: (match) => `${labelOf(match[1][0].toUpperCase() + match[1].slice(1))} منتخب کریں`,
  },

  // Password reset OTP flow
  {
    pattern: /^Code expires in (.+)$/,
    replace: (match) => `کوڈ ${match[1]} میں ختم ہو جائے گا`,
  },
  {
    pattern: /^Resend code in (.+)$/,
    replace: (match) => `کوڈ ${match[1]} میں دوبارہ بھیجیں`,
  },
  {
    pattern: /^This verified session expires in (.+)\.$/,
    replace: (match) => `یہ تصدیق شدہ سیشن ${match[1]} میں ختم ہو جائے گا۔`,
  },
  {
    pattern: /^That code is not correct\. (\d+) attempts? left\.$/,
    replace: (match) =>
      `یہ کوڈ درست نہیں ہے۔ ${match[1]} ${match[1] === '1' ? 'کوشش باقی ہے' : 'کوششیں باقی ہیں'}۔`,
  },
  {
    pattern: /^(\d+) attempts? left for this code\.$/,
    replace: (match) => `اس کوڈ کے لیے ${match[1]} ${match[1] === '1' ? 'کوشش باقی ہے' : 'کوششیں باقی ہیں'}۔`,
  },
  {
    pattern:
      /^If (.+) has an account, we sent a 6-digit password reset code from our no-reply address\. It expires in (\d+) minutes\.$/,
    replace: (match) =>
      `اگر ${match[1]} کا اکاؤنٹ موجود ہے تو ہم نے ہمارے نو-ریپلائی ایڈریس سے 6 ہندسوں کا پاس ورڈ ری سیٹ کوڈ بھیجا ہے۔ اس کی میعاد ${match[2]} منٹ میں ختم ہو جاتی ہے۔`,
  },

  // Sync status
  {
    pattern: /^Last synced (.+)$/,
    replace: (match) => `آخری سنک: ${localizeRelative(match[1])}`,
  },
]
