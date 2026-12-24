export const DEFAULT_FESTIVAL_SETTINGS = {
  festivalName: 'Sankranti Fest',
  festivalShort: 'Sankranti Fest',
  subtitle: 'Fly · Celebrate · Unite',
  edition: '2027',
  tagline: 'Fly High. Celebrate Higher.',
  // Admin-controlled countdown settings (Asia/Kolkata)
  eventDate: '2027-01-14',
  eventTime: '09:00',
  timezone: 'Asia/Kolkata',
  eventDateISO: '2027-01-14T09:00:00+05:30',
  eventDateLabel: 'Jan 14, 2027',
  eventDayLabel: 'Thursday',
  venue: 'College Grounds',
  // Admin-controlled contact & website info (zero hardcoded private values)
  collegeName: 'Rama Chandra College of Engineering',
  collegeBadge: 'Autonomous',
  collegeShort: 'Rama Chandra College',
  organizerName: '',
  contactPerson: '',
  primaryPhone: '',
  secondaryPhone: '',
  email: '',
  address: 'Rama Chandra College of Engineering, Eluru, Andhra Pradesh',
  mapUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  otherSocialUrl: '',
  otherSocialLabel: '',
  officeHours: '',
  // Admin-only reporting link
  googleSheetUrl: '',
};

/**
 * Helper to build a timezone-consistent ISO string for Asia/Kolkata (+05:30)
 * from separate YYYY-MM-DD date and HH:MM time inputs.
 */
export function buildKolkataISO(eventDate, eventTime) {
  if (!eventDate || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return '';
  const time = eventTime && /^\d{2}:\d{2}$/.test(eventTime) ? eventTime : '09:00';
  return `${eventDate}T${time}:00+05:30`;
}

export function formatEventDisplayDate(eventDate, eventTime) {
  const iso = buildKolkataISO(eventDate, eventTime);
  if (!iso) return { dateLabel: 'Date TBA', dayLabel: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { dateLabel: 'Date TBA', dayLabel: '' };
  return {
    dateLabel: d.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    }),
    dayLabel: d.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
    }),
  };
}

/**
 * SINGLE flagship festival event: Kite Flying.
 * All obsolete categories (Competitions, Cultural Events, Food Stalls) removed.
 */
export const DEFAULT_EVENTS = [
  {
    id: 'kite-flying',
    name: 'Kite Flying',
    category: 'Flagship Event',
    shortTag: 'Kite Flying',
    description:
      'Step onto the open college grounds and paint the winter blue sky with vibrant traditional kites. Join fellow students for an unforgettable, joyful, eco-friendly Sankranti sky celebration — strictly using biodegradable cotton thread.',
    highlights: [
      'Open-sky campus celebration',
      'Eco-friendly cotton thread only',
      'All students welcome',
      'Safe designated flying zones',
    ],
    date: 'Jan 14, 2027',
    time: 'Schedule set in Festival Settings',
    venue: 'College Grounds',
    participation: 'Open to Enrolled Students',
    maxSlots: 500,
    image: '/assets/event-kite-flying.jpg',
    artwork: 'kite-battle',
    accent: 'from-orange-500 to-amber-500',
    active: true,
    order: 1,
  },
];

export const RULE_CATEGORIES = [
  {
    id: 'participation',
    title: 'Participation Rules',
    badge: 'Eligibility',
    color: 'from-sky-500 to-blue-600',
    items: [
      'Open to currently enrolled college students with a valid college ID card.',
      'Each participant must register once for Kite Flying — duplicate entries by roll number or email are blocked automatically.',
      'Carry your Digital Registration Pass (PDF or mobile QR code) for instant gate verification.',
      'Follow reporting announcements published by the organizing committee before the event.',
    ],
  },
  {
    id: 'safety',
    title: 'Kite-Flying Safety',
    badge: 'Mandatory',
    color: 'from-orange-500 to-red-500',
    items: [
      'Strictly NO glass-coated, metallic, synthetic, or Chinese manja is allowed on campus.',
      'Use only eco-friendly, biodegradable cotton thread approved by the festival team.',
      'Fly strictly inside designated ground zones — keep clear of electrical lines, trees, and parapets.',
      'Stay aware of surroundings while tracking kites; wear comfortable footwear and sun protection.',
    ],
  },
  {
    id: 'guidelines',
    title: 'General Guidelines',
    badge: 'Campus Etiquette',
    color: 'from-amber-500 to-orange-500',
    items: [
      'Follow guidance from student volunteers, faculty coordinators, and campus safety marshals.',
      'Dispose of torn kites and loose thread responsibly in designated recycling bins to protect birds.',
      'Respect fellow participants and celebrate in true Sankranti spirit of warmth and harmony.',
      'Keep your QR verification pass ready when entering the event grounds.',
    ],
  },
  {
    id: 'important',
    title: 'Important Event Info',
    badge: 'Good to Know',
    color: 'from-emerald-500 to-teal-600',
    items: [
      'Official event date, time, and countdown are updated live by admins from Festival Settings.',
      'On-campus First Aid support remains accessible throughout the celebration.',
      'Scanning your pass QR code with any phone camera opens the public verification page.',
      'Schedule adjustments due to wind or weather conditions will be announced on campus.',
    ],
  },
];

export const DEPARTMENTS = [
  'CSE',
  'CSE (AI & ML)',
  'CSE (Cyber Security)',
  'CSE (Data Science)',
  'IT',
  'ECE',
  'EEE',
  'Mechanical',
  'Civil',
  'Chemical',
  'MBA',
  'MCA',
  'Other',
];

export const ACADEMIC_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / Masters'];
