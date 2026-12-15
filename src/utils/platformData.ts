export type FeatureImplementationStatus =
  | 'VERIFIED IN CODE'
  | 'PARTIALLY IMPLEMENTED'
  | 'PROPOSED'
  | 'BLOCKED';

export interface LabelArtist {
  id: string;
  name: string;
  role: string;
  summary: string;
  catalogueStatus: string;
  links: Array<{ label: string; url: string }>;
}

export interface LabelRelease {
  id: string;
  title: string;
  artist: string;
  releaseType: 'Single' | 'EP' | 'Album' | 'Catalogue';
  releaseDate: string | null;
  credits: string | null;
  tracks: string[];
  links: Array<{ label: string; url: string }>;
  note: string;
}

export interface StoreProduct {
  id: string;
  slug: string;
  divisionCategory: 'beats' | 'vst' | 'digital' | 'services';
  title: string;
  subtitle: string;
  priceLabel: string;
  genreOrType: string;
  bpm?: number;
  musicalKey?: string;
  audioPreviewStatus: 'pending_upload' | 'not_applicable';
  checkoutItemId?: string;
  checkoutMode: 'stripe_catalogue' | 'enquiry_only' | 'activation_pending';
  statusBadge: string;
  description: string;
  features: string[];
  enquiryPath?: string;
}

export interface AuditSystemEntry {
  area: string;
  status: FeatureImplementationStatus;
  summary: string;
}

export const BRAND_POSITIONING = {
  name: 'Lukulu Recordings',
  tagline: 'Music. Education. Technology.',
  location: 'South Africa',
  divisions: [
    {
      id: 'label',
      title: 'Record Label',
      description:
        'Music releases, confirmed catalogue links, publishing guidance and artist or demo submissions.',
      to: '/label',
    },
    {
      id: 'academy',
      title: 'Academy',
      description:
        'Structured FL Studio and Music Business training, DAW Simulator labs and verifiable student intake.',
      to: '/academy',
    },
    {
      id: 'store',
      title: 'Store',
      description:
        'Beat licensing, VST software listings, production packs, studio bookings and creative artwork services.',
      to: '/store',
    },
  ],
} as const;

export const FLAGSHIP_ACADEMY_PACKAGE = {
  id: 'flagship-3month-fl-mb',
  title: 'FL Studio Music Production + Music Business — Three-Month Programme',
  proposedPriceZar: 10000,
  billingStructure: 'Once-off (proposed commercial package)',
  statusLabel: 'Proposed commercial package · pending payment price configuration',
  availabilityNote:
    'Proposed pricing shown for transparent programme planning. Live online payments continue using verified Stripe Price IDs only once configured and confirmed.',
  includedItems: [
    'Structured course curriculum (FL Studio Music Production + Music Business)',
    'Digital learning material and structured study notes',
    'Recorded video lessons as released for each active module',
    'Practical music production exercises and beat projects',
    'Lukulu DAW Simulator interactive practice access',
    'Assignments and practical feedback assessments',
    'Unified My Account student dashboard access',
    'Attendance and module progress tracking',
    'Dedicated student support and enquiry routing',
    'Certificate eligibility only after required assessment requirements are completed',
  ],
} as const;

export const ACADEMY_PATHWAYS = [
  {
    id: 'fl-studio-pathway',
    code: 'COURSE 01',
    title: 'FL Studio Music Production',
    status: 'Curriculum structured · lessons in staged release',
    summary:
      'Step-by-step remote production training covering workflow setup, rhythm programming, melody, mixing fundamentals and final export preparation.',
    topics: [
      { title: 'Introduction to digital audio workstations', status: 'Available in curriculum' },
      { title: 'Understanding the FL Studio interface', status: 'Available in curriculum' },
      { title: 'Music production fundamentals', status: 'Available in curriculum' },
      { title: 'Rhythm and drum programming', status: 'Connected to DAW Simulator' },
      { title: 'Piano roll and MIDI', status: 'Theory drill available' },
      { title: 'Chords and melodies', status: 'Theory drill available' },
      { title: 'Bass programming', status: 'Connected to DAW Simulator' },
      { title: 'Arrangement and song structure', status: 'Planned module' },
      { title: 'Audio recording concepts', status: 'Planned module' },
      { title: 'Mixing fundamentals', status: 'Planned module' },
      { title: 'Exporting and preparing music', status: 'Planned module' },
    ],
  },
  {
    id: 'music-business-pathway',
    code: 'COURSE 02',
    title: 'Music Business',
    status: 'Curriculum structured · workshops in staged release',
    summary:
      'Practical South African and independent music business guidance from agreements and split sheets to metadata, royalties and release planning.',
    topics: [
      { title: 'Music industry fundamentals', status: 'Available in curriculum' },
      { title: 'Artist development', status: 'Available in curriculum' },
      { title: 'Record labels and music contracts', status: 'Available in curriculum' },
      { title: 'Music distribution', status: 'Guide in preparation' },
      { title: 'Publishing administration', status: 'Guide in preparation' },
      { title: 'Royalties and rights', status: 'Available in curriculum' },
      { title: 'Music registration', status: 'Guide in preparation' },
      { title: 'Release planning', status: 'Available in curriculum' },
      { title: 'Marketing and promotion', status: 'Planned module' },
      { title: 'Professional music business practices', status: 'Planned module' },
    ],
  },
] as const;

export const CONFIRMED_LABEL_LINKS = [
  {
    name: 'Lukulu Recordings Portal',
    kind: 'Confirmed label site',
    url: 'https://lukulu-recordings.vercel.app/',
  },
  {
    name: 'Beatport Label Catalogue',
    kind: 'Confirmed distributor store',
    url: 'https://www.beatport.com/label/lukulu-recordings/90528',
  },
  {
    name: 'Traxsource Label Catalogue',
    kind: 'Confirmed distributor store',
    url: 'https://www.traxsource.com/label/53294/lukulu-recordings',
  },
  {
    name: 'LabelRadar Demo Portal',
    kind: 'Confirmed demo submission link',
    url: 'https://www.labelradar.com/labels/LukuluRecordings/portal',
  },
  {
    name: 'Instagram (@lukulurecordings)',
    kind: 'Confirmed social profile',
    url: 'https://www.instagram.com/lukulurecordings/',
  },
  {
    name: 'Facebook (Lukulu Recordings)',
    kind: 'Confirmed social page',
    url: 'https://www.facebook.com/Lukulu-Recordings-111653077359354',
  },
] as const;

export const VERIFIED_LABEL_ARTISTS: LabelArtist[] = [
  {
    id: 'lukulu-roster',
    name: 'Lukulu Recordings Roster & In-House Production',
    role: 'Independent South African Label Collective',
    summary:
      'Lukulu Recordings releases Afro House, Amapiano, House, and Hip-Hop works through its confirmed catalogue stores. Individual artist biographies and streaming figures are published only once verified and approved by the label.',
    catalogueStatus: 'Confirmed catalogue active on Beatport & Traxsource',
    links: [
      { label: 'Beatport Label Page', url: 'https://www.beatport.com/label/lukulu-recordings/90528' },
      { label: 'Traxsource Label Page', url: 'https://www.traxsource.com/label/53294/lukulu-recordings' },
    ],
  },
];

export const VERIFIED_LABEL_RELEASES: LabelRelease[] = [
  {
    id: 'rel-beatport-catalogue',
    title: 'Lukulu Recordings — Beatport Official Catalogue',
    artist: 'Lukulu Recordings',
    releaseType: 'Catalogue',
    releaseDate: null,
    credits: 'Verified distributor catalogue listing',
    tracks: [],
    links: [{ label: 'Open on Beatport', url: 'https://www.beatport.com/label/lukulu-recordings/90528' }],
    note: 'Specific track dates, ISRCs and full release credits appear via the moderated release desk or directly on the store page.',
  },
  {
    id: 'rel-traxsource-catalogue',
    title: 'Lukulu Recordings — Traxsource Official Catalogue',
    artist: 'Lukulu Recordings',
    releaseType: 'Catalogue',
    releaseDate: null,
    credits: 'Verified distributor catalogue listing',
    tracks: [],
    links: [{ label: 'Open on Traxsource', url: 'https://www.traxsource.com/label/53294/lukulu-recordings' }],
    note: 'Moderated release feed items from Supabase appear alongside these verified label catalogues once published.',
  },
];

export const LABEL_PUBLISHING_SERVICES = [
  {
    id: 'demo-submission',
    title: 'Artist & Demo Submissions',
    description:
      'Send streamable demo links for A&R and label review through the structured intake form or LabelRadar.',
    to: '/enquire?category=label&service=demo-submission',
  },
  {
    id: 'release-distribution',
    title: 'Release Support & Distribution Info',
    description:
      'Request human review for upcoming single, EP, or album release preparation. Lukulu does not claim third-party distributor exclusivity.',
    to: '/enquire?category=label&service=release-distribution',
  },
  {
    id: 'publishing-guidance',
    title: 'Publishing Admin & Registration Guidance',
    description:
      'Enquire about split sheets, metadata hygiene, and registration preparation. We do not falsely claim partnership with collection societies.',
    to: '/enquire?category=label&service=artist-support',
  },
] as const;

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: 'beat_indlela',
    slug: 'indlela',
    divisionCategory: 'beats',
    title: 'Indlela',
    subtitle: 'Produced by Lukulu Recordings',
    priceLabel: 'R300 Basic · R800 Premium',
    genreOrType: 'Amapiano',
    bpm: 115,
    audioPreviewStatus: 'pending_upload',
    checkoutItemId: 'beat_indlela_basic',
    checkoutMode: 'stripe_catalogue',
    statusBadge: 'Verified checkout item',
    description:
      'Amapiano instrumental beat available under Basic (MP3, up to 5,000 streams) or Premium (WAV + stems, up to 50,000 streams) non-exclusive licence.',
    features: ['115 BPM Amapiano groove', 'Basic MP3 or Premium WAV + Stems', 'Exclusive availability from R3,500 via enquiry'],
    enquiryPath: '/enquire?category=beats&service=exclusive-availability',
  },
  {
    id: 'beat_riot',
    slug: 'riot',
    divisionCategory: 'beats',
    title: 'Riot',
    subtitle: 'Produced by Lukulu Recordings',
    priceLabel: 'R300 Basic · R800 Premium',
    genreOrType: 'Afro-house / Hip Hop',
    bpm: 90,
    audioPreviewStatus: 'pending_upload',
    checkoutItemId: 'beat_riot_basic',
    checkoutMode: 'stripe_catalogue',
    statusBadge: 'Verified checkout item',
    description:
      'Afro-house & Hip-Hop crossover beat with clear non-exclusive licensing tiers via Stripe.',
    features: ['90 BPM Afro-house / Hip Hop', 'Server-verified Stripe pricing', 'Exclusive licence inquiry option'],
    enquiryPath: '/enquire?category=beats&service=exclusive-availability',
  },
  {
    id: 'beat_melo',
    slug: 'melo',
    divisionCategory: 'beats',
    title: 'Melo',
    subtitle: 'Produced by Lukulu Recordings',
    priceLabel: 'R300 Basic · R800 Premium',
    genreOrType: 'Afro House',
    bpm: 122,
    audioPreviewStatus: 'pending_upload',
    checkoutItemId: 'beat_melo_basic',
    checkoutMode: 'stripe_catalogue',
    statusBadge: 'Verified checkout item',
    description:
      'Afro House instrumental engineered for vocalists and independent club releases.',
    features: ['122 BPM Afro House', 'Non-exclusive licence terms stated upfront', 'Direct exclusive availability check'],
    enquiryPath: '/enquire?category=beats&service=exclusive-availability',
  },
  {
    id: 'beat_lukulu_tapes',
    slug: 'lukulu_tapes',
    divisionCategory: 'beats',
    title: 'Lukulu Tapes',
    subtitle: 'Produced by Lukulu Recordings',
    priceLabel: 'R300 Basic · R800 Premium',
    genreOrType: 'House / Maskandi-inspired',
    bpm: 120,
    audioPreviewStatus: 'pending_upload',
    checkoutItemId: 'beat_lukulu_tapes_basic',
    checkoutMode: 'stripe_catalogue',
    statusBadge: 'Verified checkout item',
    description:
      'Warm South African House production blending organic rhythmic texture with club energy.',
    features: ['120 BPM House', 'Basic MP3 or Premium Stems', 'Stripe receipt & entitlement logging'],
    enquiryPath: '/enquire?category=beats&service=exclusive-availability',
  },
  {
    id: 'vst-afro-perc-engine',
    slug: 'lukulu-afro-perc-rack',
    divisionCategory: 'vst',
    title: 'Lukulu Afro-Percussion VST Utility',
    subtitle: 'VST Instrument / FL Studio Workflow Tool',
    priceLabel: 'Listing only · Activation pending',
    genreOrType: 'VST Instrument',
    audioPreviewStatus: 'not_applicable',
    checkoutMode: 'activation_pending',
    statusBadge: 'Activation pending',
    description:
      'Planned percussive instrument and tempo-synced shaker utility for FL Studio and DAW workflows. Licence-key activation and automatic updates are not yet operational.',
    features: ['Catalogue specification in preparation', 'Serial key activation pending', 'Enquire for beta release updates'],
    enquiryPath: '/enquire?category=beats&service=custom-production',
  },
  {
    id: 'vst-mix-bus-tool',
    slug: 'lukulu-gain-meter-vst',
    divisionCategory: 'vst',
    title: 'Lukulu Studio Gain & Mix Check Utility',
    subtitle: 'Audio Effect & Workflow Tool',
    priceLabel: 'Listing only · Activation pending',
    genreOrType: 'Audio Effect / Utility',
    audioPreviewStatus: 'not_applicable',
    checkoutMode: 'activation_pending',
    statusBadge: 'Activation pending',
    description:
      'Planned mixing utility plugin for gain staging and mono-compatibility checks. Listed for roadmap transparency; software licensing server is pending implementation.',
    features: ['No fabricated licence-key claims', 'Planned Windows/macOS VST3 target', 'Request notification on release'],
    enquiryPath: '/enquire?category=academy&service=course-advice',
  },
  {
    id: 'pack-sa-drums-vol1',
    slug: 'sa-log-drum-sample-kit',
    divisionCategory: 'digital',
    title: 'South African Log-Drum & Perc Sample Pack',
    subtitle: 'Sample Pack & Drum Kit (WAV / Presets)',
    priceLabel: 'Enquiry / Academy Bundle',
    genreOrType: 'Sample Pack & Presets',
    audioPreviewStatus: 'not_applicable',
    checkoutMode: 'enquiry_only',
    statusBadge: 'Enquiry / Member bundle',
    description:
      'Curated Amapiano log-drums, shakers, MIDI grooves, and FL Studio project templates. Delivered securely only to verified entitlements or confirmed orders.',
    features: ['WAV drums & percussion one-shots', 'MIDI chords and FL Studio templates', 'Entitlement-gated digital delivery'],
    enquiryPath: '/enquire?category=beats&service=custom-production',
  },
  {
    id: 'pack-fl-scripts-templates',
    slug: 'fl-studio-starter-templates',
    divisionCategory: 'digital',
    title: 'FL Studio Mix Templates & Workflow Scripts',
    subtitle: 'Templates, MIDI & Sound Libraries',
    priceLabel: 'Included in Academy · Enquiry standalone',
    genreOrType: 'Templates & Scripts',
    audioPreviewStatus: 'not_applicable',
    checkoutMode: 'enquiry_only',
    statusBadge: 'Academy / Enquiry access',
    description:
      'Organised mixer routing templates and MIDI chord starter packs designed alongside Lukulu Academy training.',
    features: ['Colour-coded bus routing', 'Royalty-free MIDI progressions', 'Protected account download entitlement'],
    enquiryPath: '/enquire?category=academy&service=course-advice',
  },
  {
    id: 'srv-studio-mixing',
    slug: 'studio-mixing',
    divisionCategory: 'services',
    title: 'Professional Track Mixing & Mastering',
    subtitle: 'Creative & Studio Service',
    priceLabel: 'Mastering R100 · Mixing R500',
    genreOrType: 'Studio Service',
    audioPreviewStatus: 'not_applicable',
    checkoutItemId: 'studio_mixing',
    checkoutMode: 'stripe_catalogue',
    statusBadge: 'Verified checkout item',
    description:
      'Remote or in-studio mixing, vocal recording (R300/hr), podcast sessions, and release-ready mastering with server-verified booking deposits.',
    features: ['Server-side Stripe Price verification', 'Remote stem delivery supported', 'Direct booking schedule request'],
    enquiryPath: '/enquire?category=studio&service=mixing',
  },
  {
    id: 'srv-custom-beat-edit',
    slug: 'custom-production-artwork',
    divisionCategory: 'services',
    title: 'Beat Customisation, Audio Editing & Release Design',
    subtitle: 'Production & Creative Consultation',
    priceLabel: 'From R200 (Design) · Custom Quote',
    genreOrType: 'Creative Service',
    audioPreviewStatus: 'not_applicable',
    checkoutItemId: 'design_cover',
    checkoutMode: 'stripe_catalogue',
    statusBadge: 'Checkout & Enquiry',
    description:
      'Cover artwork (R250), event posters (R200), album packaging (R500), video editing (R800), plus beat customisation and audio editing consultation.',
    features: ['Fixed Stripe checkout for design items', 'Consultation enquiry for custom beat edits', 'Delivered directly to artist account/email'],
    enquiryPath: '/enquire?category=beats&service=custom-production',
  },
];

export const PLATFORM_AUDIT_MATRIX: AuditSystemEntry[] = [
  {
    area: 'Unified Brand & 4-Item Navigation (Label, Academy, Store, My Account)',
    status: 'VERIFIED IN CODE',
    summary: 'Implemented across Navbar, HomePage, and dedicated division routes.',
  },
  {
    area: 'Stripe Checkout, Catalog Price IDs & Webhook Ledger',
    status: 'PARTIALLY IMPLEMENTED',
    summary:
      'Code is verified in api/checkout.ts and api/stripe-webhook.ts, but live payments require STRIPE_* and Supabase credentials in environment.',
  },
  {
    area: 'Supabase Auth & RLS Commerce Schema',
    status: 'BLOCKED',
    summary:
      'Schema migration exists in supabase/migrations/20260720020000_lar_commerce_foundation.sql; requires live Supabase URL/keys to activate.',
  },
  {
    area: 'Firebase Auth + Google Drive Studio Vault & Gmail Desk',
    status: 'VERIFIED IN CODE',
    summary:
      'Client-side OAuth popup and Drive/Gmail operations are present in src/lib/googleDrive.ts and src/lib/gmail.ts.',
  },
  {
    area: 'Academy R10,000 Three-Month Flagship Package',
    status: 'PROPOSED',
    summary:
      'Documented clearly on /academy as a proposed configurable package; does not alter existing live Stripe price IDs.',
  },
  {
    area: 'VST Plugin Activation & Digital File Download Server',
    status: 'PROPOSED',
    summary:
      'Store listings clearly mark VST activation and entitlement-gated file downloads as pending server implementation.',
  },
];

export function filterStoreProducts(
  products: StoreProduct[],
  category: 'all' | StoreProduct['divisionCategory'],
  query: string,
): StoreProduct[] {
  const needle = query.trim().toLowerCase();
  return products.filter((product) => {
    const categoryMatch = category === 'all' || product.divisionCategory === category;
    if (!categoryMatch) return false;
    if (!needle) return true;
    return [
      product.title,
      product.subtitle,
      product.genreOrType,
      product.description,
      ...product.features,
    ]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });
}

export function deriveAccountRoles(options: {
  hasSupabaseSession: boolean;
  hasGoogleSession: boolean;
  email: string | null;
  hasMemberships: boolean;
  hasEntitlements: boolean;
  hasOrders: boolean;
  hasApplication: boolean;
  isStaffVerified: boolean;
}) {
  const roles: Array<'customer' | 'student' | 'artist' | 'staff'> = [];
  if (options.hasSupabaseSession || options.hasGoogleSession) {
    if (options.hasOrders || (!options.hasMemberships && !options.hasApplication)) {
      roles.push('customer');
    }
    if (options.hasMemberships || options.hasEntitlements || options.hasApplication) {
      roles.push('student');
    }
    if (options.hasGoogleSession) {
      roles.push('artist');
    }
    if (options.isStaffVerified) {
      roles.push('staff');
    }
  }
  return {
    roles,
    primaryLabel: options.isStaffVerified
      ? 'Verified Staff / Admin'
      : options.hasMemberships || options.hasApplication
        ? 'Student & Customer'
        : options.hasSupabaseSession || options.hasGoogleSession
          ? 'Customer & Artist Account'
          : 'Guest',
  };
}
