import { z } from 'zod';
import {
  DEFAULT_PLAN_OFFER,
  DEFAULT_SITE_SECTIONS,
  SECTION_OFF_ACTIONS,
  SITE_SECTIONS,
  ALERT_EVENTS,
  FEATURE_DAYS,
  PAYMENT_STATUSES,
  SITE_VISIT_STATUSES,
  TEAM_ROLES,
  VERIFICATION_STATUSES,
  type AlertEvent,
  ALL_PROPERTY_TYPES,
  BLOG_CATEGORIES,
  BLOG_STATUSES,
  AMENITIES,
  AREA_TYPES,
  AREA_UNITS,
  CATEGORIES,
  ENQUIRY_STATUSES,
  LOAN_EMPLOYMENT,
  LOAN_PURPOSES,
  LOAN_STAGES,
  FAQ_CATEGORIES,
  LISTING_TYPES,
  OTP_LENGTH,
  OTP_PURPOSES,
  OWNERSHIP_TYPES,
  POSSESSION_STATUSES,
  TRANSACTION_TYPES,
  USER_ROLES,
  SUPPORT_MAX_IMAGES,
  SUPPORT_STATUSES,
  SUPPORT_TOPICS,
  LISTING_ROLES,
  SEARCH_RANKS,
  AUTO_REFRESH_DAYS,
  USER_SETTABLE_STATUSES,
  USER_STATUSES,
  ENQUIRY_TYPES,
  FURNISHING_STATUSES,
  LISTING_VISIBILITY,
  MAX_MONEY_INR,
  PAGE_SIZE_DEFAULT,
  PAGE_SIZE_MAX,
  PARKING_OPTIONS,
  PREFERRED_TENANTS,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  PG_GENDERS,
  PG_SHARING,
  PLOT_APPROVALS,
  FARM_LAND_USES,
  FARM_WATER_SOURCES,
  FARM_ELECTRICITY,
  FARM_FEATURES,
  isFarmType,
  POSTED_WITHIN_DAYS,
  PROJECT_STAGES,
  PROJECT_STATUSES,
  PROJECT_UNIT_TYPES,
  REPORT_REASONS,
  REPORT_STATUSES,
  SORT_OPTIONS,
  LANDMARK_KINDS,
  TYPES_REQUIRING_ROOMS,
  type Category,
  type PropertyType,
} from './constants.js';
import { SLUG_PATTERN } from './slug.js';

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

const money = z
  .number({ error: 'Must be a number' })
  .int('Use whole rupees')
  .min(0, 'Cannot be negative')
  .max(MAX_MONEY_INR, 'Amount looks too large');

const optionalMoney = money.nullable().optional();

const count = (max: number) => z.number().int().min(0).max(max);

const slug = z.string().trim().toLowerCase().max(100).regex(SLUG_PATTERN, 'Invalid slug');

export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');

/** Plain text only: strips angle brackets so stored content can never become markup. */
const plainText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .transform((s) => s.replace(/[<>]/g, ''));

/* ------------------------------------------------------------------ */
/* Public search                                                       */
/* ------------------------------------------------------------------ */

/** Accepts "a,b" or repeated params; returns a de-duplicated array. */
const csvList = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      if (!v) return undefined;
      const parts = (Array.isArray(v) ? v : v.split(',')).map((s) => s.trim()).filter(Boolean);
      const allowed = parts.filter((p): p is T[number] =>
        (values as readonly string[]).includes(p),
      );
      return allowed.length ? Array.from(new Set(allowed)) : undefined;
    });

/** Lenient number parser for query strings: invalid input is dropped, not rejected. */
const queryNumber = (min: number, max: number) =>
  z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => {
      if (v === undefined || v === '') return undefined;
      const n = typeof v === 'number' ? v : Number(String(v).replace(/[,\s₹]/g, ''));
      if (!Number.isFinite(n)) return undefined;
      return Math.min(Math.max(Math.round(n), min), max);
    });

const queryEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .optional()
    .transform((v) =>
      v && (values as readonly string[]).includes(v) ? (v as T[number]) : undefined,
    );

const queryBool = z
  .union([z.string(), z.boolean()])
  .optional()
  .transform((v) => (v === true || v === 'true' || v === '1' ? true : undefined));

/** A map pin. Limited to India's bounding box so a swapped lat/lng is caught. */
export const geoPointSchema = z.object({
  lat: z.number().min(6, 'Pin must be in India').max(37.5, 'Pin must be in India'),
  lng: z.number().min(68, 'Pin must be in India').max(97.5, 'Pin must be in India'),
});
export type GeoPoint = z.output<typeof geoPointSchema>;

/** YouTube watch/share/shorts links only; embedded with youtube-nocookie on the page. */
const videoUrl = z
  .string()
  .trim()
  .max(200)
  .refine(
    (v) => /^https:\/\/(www\.)?(youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)[\w-]{6,}/.test(v),
    'Use a YouTube link',
  );

const querySlug = z
  .string()
  .optional()
  .transform((v) => {
    if (!v) return undefined;
    const s = v.trim().toLowerCase();
    return SLUG_PATTERN.test(s) && s.length <= 100 ? s : undefined;
  });

/**
 * Public property search. Designed to be forgiving: unknown or invalid values
 * are discarded so a mangled shared URL still shows results instead of an error.
 */
export const propertySearchSchema = z
  .object({
    listingType: queryEnum(LISTING_TYPES),
    category: queryEnum(CATEGORIES as unknown as readonly [Category, ...Category[]]),
    propertyType: csvList(
      ALL_PROPERTY_TYPES as unknown as readonly [PropertyType, ...PropertyType[]],
    ),
    city: querySlug,
    locality: querySlug,
    minPrice: queryNumber(0, MAX_MONEY_INR),
    maxPrice: queryNumber(0, MAX_MONEY_INR),
    furnishing: csvList(FURNISHING_STATUSES),
    bedrooms: queryNumber(0, 10),
    bathrooms: queryNumber(0, 10),
    minArea: queryNumber(0, 10_000_000),
    maxArea: queryNumber(0, 10_000_000),
    amenities: csvList(AMENITIES),
    parking: queryBool,
    availableNow: queryBool,
    featured: queryBool,
    possession: queryEnum(POSSESSION_STATUSES),
    postedBy: queryEnum(['owner', 'agent', 'builder', 'nexus'] as const),
    verified: queryBool,
    withPhotos: queryBool,
    rera: queryBool,
    plotApproval: csvList(PLOT_APPROVALS),
    farmLandUse: csvList(FARM_LAND_USES),
    farmWater: csvList(FARM_WATER_SOURCES),
    pgGender: queryEnum(PG_GENDERS),
    pgFood: queryBool,
    postedWithin: queryNumber(1, 30).transform((v) =>
      v === undefined ? undefined : (POSTED_WITHIN_DAYS.find((d) => d >= v) ?? 30),
    ),
    project: querySlug,
    /** Listings by one poster, for agent and builder profile pages. */
    poster: z
      .string()
      .optional()
      .transform((v) => (v && /^[a-f0-9]{24}$/i.test(v) ? v : undefined)),
    q: z
      .string()
      .optional()
      .transform((v) => (v ? v.trim().slice(0, 80) || undefined : undefined)),
    sort: queryEnum(SORT_OPTIONS).transform((v) => v ?? 'newest'),
    page: queryNumber(1, 1000).transform((v) => v ?? 1),
    limit: queryNumber(1, PAGE_SIZE_MAX).transform((v) => v ?? PAGE_SIZE_DEFAULT),
  })
  .transform((q) => {
    // Swap inverted ranges instead of returning nothing.
    if (q.minPrice !== undefined && q.maxPrice !== undefined && q.minPrice > q.maxPrice) {
      [q.minPrice, q.maxPrice] = [q.maxPrice, q.minPrice];
    }
    // Possession only applies to sale listings.
    if (q.listingType !== 'sale') q.possession = undefined;
    if (q.minArea !== undefined && q.maxArea !== undefined && q.minArea > q.maxArea) {
      [q.minArea, q.maxArea] = [q.maxArea, q.minArea];
    }
    // Locality only makes sense inside a city.
    if (q.locality && !q.city) q.locality = undefined;
    // Drop property types that don't belong to the chosen category.
    if (q.category && q.propertyType) {
      const allowed = PROPERTY_TYPES[q.category] as readonly string[];
      const kept = q.propertyType.filter((t) => allowed.includes(t));
      q.propertyType = kept.length ? kept : undefined;
    }
    return q;
  });

export type PropertySearch = z.output<typeof propertySearchSchema>;

/* ------------------------------------------------------------------ */
/* Property (admin)                                                    */
/* ------------------------------------------------------------------ */

/** HTTPS (Cloudinary/S3), local dev uploads, or site-relative paths used by demo content. */
const imageUrl = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (v) =>
      /^https:\/\/[^\s]+$/.test(v) ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/[^\s]*$/.test(v) ||
      /^\/[a-z0-9/_.-]+$/i.test(v),
    'Image URL must be HTTPS',
  );

export const propertyImageSchema = z.object({
  url: imageUrl,
  publicId: z.string().max(300).optional(),
  alt: plainText(0, 160).default(''),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  isDemo: z.boolean().optional(),
});

/**
 * Fields a signed-in user (owner, agent or builder) may set on their own listing.
 * Admin-only fields are layered on top in `propertyBase`.
 */
const userPropertyFields = {
  listingType: z.enum(LISTING_TYPES),
  title: plainText(8, 140),
  description: plainText(30, 6000),
  highlights: z.array(plainText(2, 140)).max(12).default([]),
  category: z.enum(CATEGORIES),
  propertyType: z.enum(ALL_PROPERTY_TYPES as unknown as readonly [PropertyType, ...PropertyType[]]),

  citySlug: slug,
  localitySlug: slug,
  /** Public-safe address line (e.g. "Near Gandhi Path, Vaishali Nagar"). Never the exact unit. */
  approvedAddress: plainText(0, 200).default(''),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Pincode must be 6 digits')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  projectName: plainText(0, 120).optional(),

  /** Monthly rent for rent listings; total asking price for sale listings. Whole rupees. */
  price: money.min(1, 'Price is required'),
  priceNegotiable: z.boolean().default(false),
  maintenanceCharges: optionalMoney,
  maintenanceIncluded: z.boolean().default(false),
  brokerage: plainText(0, 120).optional(),

  // Rent only
  securityDeposit: optionalMoney,
  lockInMonths: count(120).nullable().optional(),
  rentalTerms: plainText(0, 2000).optional(),
  preferredTenants: z.array(z.enum(PREFERRED_TENANTS)).max(5).default([]),
  availableFrom: z.coerce.date().nullable().optional(),

  // Sale only
  possessionStatus: z.enum(POSSESSION_STATUSES).nullable().optional(),
  possessionDate: z.coerce.date().nullable().optional(),
  transactionType: z.enum(TRANSACTION_TYPES).nullable().optional(),
  ownershipType: z.enum(OWNERSHIP_TYPES).nullable().optional(),
  reraId: plainText(0, 60).optional(),

  areaValue: z.number().positive('Area must be positive').max(10_000_000),
  areaUnit: z.enum(AREA_UNITS),
  areaType: z.enum(AREA_TYPES).default('carpet'),

  bedrooms: count(20).nullable().optional(),
  bathrooms: count(20).nullable().optional(),
  balconies: count(20).nullable().optional(),
  floorNumber: z.number().int().min(-5).max(200).nullable().optional(),
  totalFloors: z.number().int().min(0).max(200).nullable().optional(),
  facing: plainText(0, 30).optional(),
  ageOfPropertyYears: count(200).nullable().optional(),

  furnishingStatus: z.enum(FURNISHING_STATUSES),
  amenities: z.array(z.enum(AMENITIES)).max(AMENITIES.length).default([]),
  parking: z.enum(PARKING_OPTIONS).default('none'),
  suitableFor: z.array(plainText(2, 60)).max(12).default([]),
  washrooms: count(50).nullable().optional(),

  images: z.array(propertyImageSchema).max(30).default([]),
  coverImageIndex: z.number().int().min(0).default(0),

  /** Approximate pin; shown on the map. Owners may place it near, not on, the building. */
  location: geoPointSchema.nullable().optional(),
  videoUrl: videoUrl.optional().or(z.literal('').transform(() => undefined)),
  /** Set when the listing is a unit in a NEXUS project page. */
  projectId: objectIdSchema.nullable().optional(),

  // Plots
  plotApproval: z.enum(PLOT_APPROVALS).nullable().optional(),
  cornerPlot: z.boolean().default(false),
  roadWidthFt: count(300).nullable().optional(),
  openSides: z.number().int().min(1).max(4).nullable().optional(),
  boundaryWall: z.boolean().default(false),

  // Farms (farmhouse and farm land)
  farmLandUse: z.enum(FARM_LAND_USES).nullable().optional(),
  farmWaterSource: z.enum(FARM_WATER_SOURCES).nullable().optional(),
  farmElectricity: z.enum(FARM_ELECTRICITY).nullable().optional(),
  farmFeatures: z.array(z.enum(FARM_FEATURES)).max(FARM_FEATURES.length).default([]),
  /** Built-up area of the house on a farmhouse plot, in sq ft. */
  farmhouseAreaSqft: count(1_000_000).nullable().optional(),

  // PG / hostel
  pgSharing: z.array(z.enum(PG_SHARING)).max(PG_SHARING.length).default([]),
  pgGender: z.enum(PG_GENDERS).nullable().optional(),
  pgFoodIncluded: z.boolean().default(false),
};

const propertyBase = z.object({
  ...userPropertyFields,
  /** Admins may list a property at ₹0; it is shown as "Free". Users must enter at least ₹1. */
  price: z
    .number({ error: 'Price is required (enter 0 to list it as Free)' })
    .int('Use whole rupees')
    .min(0, 'Cannot be negative')
    .max(MAX_MONEY_INR, 'Amount looks too large'),
  slug: slug.optional(),
  status: z.enum(PROPERTY_STATUSES).default('draft'),
  /** "unlisted" = reachable by direct link only; hidden from search, home and sitemap. */
  listingVisibility: z.enum(LISTING_VISIBILITY).default('public'),
  state: plainText(2, 60).optional(),
  featured: z.boolean().default(false),
  verified: z.boolean().default(false),
  isDemo: z.boolean().default(false),
  ownerReference: plainText(0, 200).optional(),
  internalNotes: plainText(0, 4000).optional(),
  moderationNote: plainText(0, 1000).optional(),
  seoTitle: plainText(0, 70).optional(),
  seoDescription: plainText(0, 170).optional(),
});

type PropertyBaseInput = z.infer<typeof propertyBase>;

function refineProperty(p: Partial<PropertyBaseInput>, ctx: z.RefinementCtx) {
  if (p.category && p.propertyType) {
    const allowed = PROPERTY_TYPES[p.category] as readonly string[];
    if (!allowed.includes(p.propertyType)) {
      ctx.addIssue({
        code: 'custom',
        path: ['propertyType'],
        message: `"${p.propertyType}" is not a ${p.category} property type`,
      });
    }
  }
  if (p.propertyType && TYPES_REQUIRING_ROOMS.includes(p.propertyType)) {
    if (p.bedrooms === undefined || p.bedrooms === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['bedrooms'],
        message: 'Bedrooms are required for this property type',
      });
    }
    if (p.bathrooms === undefined || p.bathrooms === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['bathrooms'],
        message: 'Bathrooms are required for this property type',
      });
    }
  }
  if (
    p.floorNumber !== undefined &&
    p.floorNumber !== null &&
    p.totalFloors !== undefined &&
    p.totalFloors !== null &&
    p.floorNumber > p.totalFloors
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['floorNumber'],
      message: 'Floor cannot exceed total floors',
    });
  }
  if (
    p.images &&
    p.coverImageIndex !== undefined &&
    p.images.length > 0 &&
    p.coverImageIndex >= p.images.length
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['coverImageIndex'],
      message: 'Cover image must be one of the uploaded images',
    });
  }
  if ((p.status === 'published' || p.status === 'pending') && p.images && p.images.length === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['images'],
      message: 'Add at least one photo before publishing',
    });
  }
  if (p.propertyType === 'pg' && p.listingType === 'sale') {
    ctx.addIssue({
      code: 'custom',
      path: ['listingType'],
      message: 'A PG can only be listed for rent',
    });
  }
  if (p.propertyType && isFarmType(p.propertyType) && p.listingType === 'rent') {
    ctx.addIssue({
      code: 'custom',
      path: ['listingType'],
      message: 'Farms can only be listed for sale',
    });
  }
  if (p.listingType === 'rent' && p.status === 'sold') {
    ctx.addIssue({ code: 'custom', path: ['status'], message: 'A rental listing cannot be sold' });
  }
  if (p.listingType === 'sale' && p.status === 'rented') {
    ctx.addIssue({ code: 'custom', path: ['status'], message: 'A sale listing cannot be rented' });
  }
}

export const propertyCreateSchema = propertyBase.superRefine(refineProperty);
export type PropertyCreateInput = z.input<typeof propertyCreateSchema>;
export type PropertyCreate = z.output<typeof propertyCreateSchema>;

/** Partial update; cross-field rules are re-checked by the service against the merged document. */
export const propertyUpdateSchema = propertyBase.partial().strict();
export type PropertyUpdate = z.output<typeof propertyUpdateSchema>;

export const propertyValidateMerged = (merged: Partial<PropertyBaseInput>) =>
  propertyBase.partial().superRefine(refineProperty).safeParse(merged);

export const propertyStatusChangeSchema = z.object({
  status: z.enum(PROPERTY_STATUSES),
  /** Shown to the poster when a listing is rejected. */
  note: plainText(0, 1000).optional(),
});

/* ---- Listings posted by signed-in users ---- */

const userPropertyBase = z.object({
  ...userPropertyFields,
  /** "draft" saves without review; "pending" submits for review. */
  status: z.enum(['draft', 'pending']).default('draft'),
});

export const userPropertyCreateSchema = userPropertyBase.strict().superRefine(refineProperty);
export type UserPropertyCreate = z.output<typeof userPropertyCreateSchema>;
export type UserPropertyCreateInput = z.input<typeof userPropertyCreateSchema>;
export const userPropertyUpdateSchema = userPropertyBase.partial().strict();
export type UserPropertyUpdate = z.output<typeof userPropertyUpdateSchema>;
export const userPropertyStatusSchema = z.object({ status: z.enum(USER_SETTABLE_STATUSES) });

export const adminPropertyQuerySchema = z.object({
  status: queryEnum(PROPERTY_STATUSES),
  listingType: queryEnum(LISTING_TYPES),
  postedBy: queryEnum(['nexus', 'users'] as const),
  userId: z
    .string()
    .optional()
    .transform((v) => (v && /^[a-f0-9]{24}$/i.test(v) ? v : undefined)),
  category: queryEnum(CATEGORIES),
  city: querySlug,
  featured: queryBool,
  demo: queryBool,
  q: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim().slice(0, 80) || undefined : undefined)),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 100).transform((v) => v ?? 20),
});

/* ------------------------------------------------------------------ */
/* Enquiries & submissions                                             */
/* ------------------------------------------------------------------ */

/** Honeypot: real users never see this field; any value marks the request as spam. */
const honeypot = z.string().max(200).optional();

/** Extra details sent with a home loan enquiry. */
export const loanDetailsSchema = z.object({
  amount: z.coerce.number().int().min(100_000, 'Enter at least ₹1 Lakh').max(500_000_000),
  monthlyIncome: z.coerce.number().int().min(0).max(100_000_000).optional(),
  employment: z.enum(LOAN_EMPLOYMENT),
  purpose: z.enum(LOAN_PURPOSES),
  /** Lender whose offer the visitor clicked in the rates table. */
  lender: plainText(0, 80).optional(),
});
export type LoanDetailsInput = z.input<typeof loanDetailsSchema>;

export const enquiryCreateSchema = z
  .object({
    type: z.enum(ENQUIRY_TYPES).default('general'),
    name: plainText(2, 80),
    phone: z.string().trim().min(8).max(25),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(120)
      .email('Enter a valid email')
      .optional()
      .or(z.literal('').transform(() => undefined)),
    message: plainText(0, 2000).default(''),
    propertyId: objectIdSchema.optional(),
    projectId: objectIdSchema.optional(),
    sourcePage: z.string().trim().max(300).optional(),
    preferredContactTime: plainText(0, 60).optional(),
    consent: z.literal(true, { error: 'Please agree to be contacted' }),
    website: honeypot,
    /** Milliseconds the form was open; very fast submissions are treated as bots. */
    elapsedMs: z.number().int().min(0).max(86_400_000).optional(),
    /** Required for home loan enquiries, ignored otherwise. */
    loan: loanDetailsSchema.optional(),
  })
  .refine((v) => v.type !== 'home-loan' || v.loan, {
    path: ['loan'],
    message: 'Loan details are required',
  });
export type EnquiryCreateInput = z.input<typeof enquiryCreateSchema>;

export const enquiryUpdateSchema = z
  .object({
    status: z.enum(ENQUIRY_STATUSES).optional(),
    followUpAt: z.coerce.date().nullable().optional(),
    assignedTo: plainText(0, 80).optional(),
    note: plainText(1, 2000).optional(),
    /** Home loan leads only. */
    loanStage: z.enum(LOAN_STAGES).optional(),
    /** Bank the lead was passed to ('' clears it). */
    loanBank: plainText(0, 80).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const adminEnquiryQuerySchema = z.object({
  status: queryEnum(ENQUIRY_STATUSES),
  type: queryEnum(ENQUIRY_TYPES),
  propertyId: z
    .string()
    .optional()
    .transform((v) => (v && /^[a-f0-9]{24}$/i.test(v) ? v : undefined)),
  q: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim().slice(0, 80) || undefined : undefined)),
  from: z.coerce.date().optional().catch(undefined),
  to: z.coerce.date().optional().catch(undefined),
  followUpDue: queryBool,
  /** "me", "none" or a team member id. */
  assignee: z
    .string()
    .optional()
    .transform((v) =>
      v === 'me' || v === 'none' || (v && /^[a-f0-9]{24}$/i.test(v)) ? v : undefined,
    ),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 100).transform((v) => v ?? 20),
});

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(1).max(200),
});

export const passwordPolicy = z
  .string()
  .min(12, 'Use at least 12 characters')
  .max(200)
  .refine(
    (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v),
    'Use upper- and lower-case letters and a number',
  );

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: passwordPolicy,
});

/* ---- Website users ---- */

/** Users: at least 8 characters with a letter and a number. */
export const userPasswordPolicy = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(200)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Use at least one letter and one number');

const email = z.string().trim().toLowerCase().max(120).email('Enter a valid email address');
const phoneInput = z.string().trim().min(8, 'Enter a valid mobile number').max(25);

export const signupSchema = z
  .object({
    role: z.enum(USER_ROLES),
    name: plainText(2, 80),
    email,
    phone: phoneInput,
    password: userPasswordPolicy,
    /** Agency name for agents, company name for builders. */
    companyName: plainText(0, 120).optional(),
    reraNumber: plainText(0, 60).optional(),
    citySlug: slug.optional().or(z.literal('').transform(() => undefined)),
    acceptTerms: z.literal(true, { error: 'Please accept the terms to continue' }),
    website: honeypot,
  })
  .superRefine((v, ctx) => {
    if ((v.role === 'agent' || v.role === 'builder') && !v.companyName?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['companyName'],
        message: v.role === 'agent' ? 'Enter your agency name' : 'Enter your company name',
      });
    }
  });
export type SignupInput = z.input<typeof signupSchema>;

/** Email or mobile number plus password. */
export const userLoginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or mobile number').max(120),
  password: z.string().min(1, 'Enter your password').max(200),
});

export const otpRequestSchema = z.object({
  phone: phoneInput,
  purpose: z.enum(OTP_PURPOSES),
});

const otpCode = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), `Enter the ${OTP_LENGTH}-digit code`);

export const otpLoginSchema = z.object({ phone: phoneInput, code: otpCode });

/** Who a visitor says they are when they ask to see a poster's number. */
export const CONTACT_INTENTS = ['tenant', 'buyer', 'broker', 'owner'] as const;
export type ContactIntent = (typeof CONTACT_INTENTS)[number];

/** Quick sign-up from the "view number" popup: details, then an OTP, no password. */
export const quickStartSchema = z.object({
  intent: z.enum(CONTACT_INTENTS),
  name: plainText(2, 80),
  email,
  phone: phoneInput,
  acceptTerms: z.literal(true, { error: 'Please accept the terms to continue' }),
  website: honeypot,
});
export type QuickStartInput = z.input<typeof quickStartSchema>;
export const quickVerifySchema = quickStartSchema.extend({ code: otpCode });
export const otpVerifySchema = z.object({ code: otpCode });

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(3).max(120),
});

export const resetPasswordSchema = z
  .object({
    /** Either a phone + OTP code, or an emailed reset token. */
    phone: phoneInput.optional(),
    code: otpCode.optional(),
    token: z.string().trim().min(20).max(200).optional(),
    password: userPasswordPolicy,
  })
  .refine((v) => Boolean(v.token) || Boolean(v.phone && v.code), 'Missing reset code');

export const userChangePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: userPasswordPolicy,
});

export const profileUpdateSchema = z
  .object({
    name: plainText(2, 80),
    email,
    phone: phoneInput,
    companyName: plainText(0, 120),
    reraNumber: plainText(0, 60),
    about: plainText(0, 1000),
    citySlug: slug.or(z.literal('')),
    /** Agents and builders: shown on their public profile page. */
    experienceYears: count(80).nullable(),
    website: z.union([z.url({ protocol: /^https$/ }).max(200), z.literal('')]),
    logoUrl: imageUrl.or(z.literal('')),
    localities: z.array(slug).max(40),
    /** Let signed-in visitors see this number on the user's listings. */
    showPhone: z.boolean(),
    whatsappEnabled: z.boolean(),
  })
  .partial()
  .strict();

export const adminUserQuerySchema = z.object({
  role: queryEnum(USER_ROLES),
  status: queryEnum(USER_STATUSES),
  verified: queryBool,
  q: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim().slice(0, 80) || undefined : undefined)),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 100).transform((v) => v ?? 20),
});

export const adminUserUpdateSchema = z
  .object({
    status: z.enum(USER_STATUSES),
    /** Agents and builders whose documents the team has checked get a "Verified" badge. */
    verified: z.boolean(),
    note: plainText(0, 1000),
  })
  .partial()
  .strict();

/* ------------------------------------------------------------------ */
/* Locations, FAQs, settings                                           */
/* ------------------------------------------------------------------ */

/**
 * Search copy for one deal type of a location page (Buy or Rent), so
 * /buy/jaipur and /rent/jaipur can each target their own keywords.
 * Empty fields fall back to the shared SEO fields and the built-in defaults.
 */
export const dealSeoSchema = z.object({
  title: plainText(0, 70).optional(),
  description: plainText(0, 170).optional(),
  h1: plainText(0, 90).optional(),
  intro: plainText(0, 3000).optional(),
});

export const localitySchema = z.object({
  name: plainText(2, 80),
  slug: slug.optional(),
  active: z.boolean().default(true),
  /** Unique copy for the locality landing page. Pages without it are not indexed. */
  intro: plainText(0, 3000).default(''),
  seoTitle: plainText(0, 70).optional(),
  seoDescription: plainText(0, 170).optional(),
  buySeo: dealSeoSchema.optional(),
  rentSeo: dealSeoSchema.optional(),
  /** Map centre for the locality page. */
  center: geoPointSchema.nullable().optional(),
  /** Short points for the locality page, e.g. "10 min to Ajmer Road". */
  highlights: z.array(plainText(2, 120)).max(10).default([]),
  /** Schools, hospitals, malls etc. shown as "Nearby". */
  landmarks: z
    .array(
      z.object({
        name: plainText(2, 80),
        kind: z.enum(LANDMARK_KINDS),
        location: geoPointSchema.nullable().optional(),
      }),
    )
    .max(30)
    .default([]),
});

export const cityCreateSchema = z.object({
  name: plainText(2, 60),
  slug: slug.optional(),
  state: plainText(2, 60),
  active: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  intro: plainText(0, 4000).default(''),
  seoTitle: plainText(0, 70).optional(),
  seoDescription: plainText(0, 170).optional(),
  buySeo: dealSeoSchema.optional(),
  rentSeo: dealSeoSchema.optional(),
  localities: z.array(localitySchema).max(300).default([]),
});
export const cityUpdateSchema = cityCreateSchema.partial().strict();

export const faqCreateSchema = z.object({
  question: plainText(5, 200),
  answer: plainText(5, 3000),
  category: z.enum(FAQ_CATEGORIES).default('general'),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  published: z.boolean().default(true),
  showOnHome: z.boolean().default(false),
});
export const faqUpdateSchema = faqCreateSchema.partial().strict();

const optionalUrl = z
  .union([z.url({ protocol: /^https$/ }).max(300), z.literal('')])
  .optional()
  .transform((v) => v || undefined);

export const HOME_BANNER_PLACEMENTS = ['top', 'middle', 'lower'] as const;

/** A promotional banner an admin places on the home page (offers, partners, campaigns). */
export const homeBannerSchema = z.object({
  id: z.string().trim().min(1).max(40),
  placement: z.enum(HOME_BANNER_PLACEMENTS).default('middle'),
  imageUrl: imageUrl,
  title: plainText(0, 80).default(''),
  text: plainText(0, 200).default(''),
  buttonLabel: plainText(0, 30).default(''),
  /** Site path like /buy or a full https link. */
  link: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || /^\/[^\s]*$/.test(v) || /^https:\/\/[^\s]+$/.test(v), {
      message: 'Link must start with / or https://',
    })
    .default(''),
  active: z.boolean().default(true),
});
export type HomeBannerInput = z.input<typeof homeBannerSchema>;

/** One row of the public home loan rates table. Rates are typed in by the team. */
export const loanLenderSchema = z.object({
  name: plainText(2, 80),
  kind: z.enum(['bank', 'hfc']).default('bank'),
  /** Starting rate, % a year. */
  rateFrom: z.coerce.number().min(1).max(30),
  maxTenureYears: z.coerce.number().int().min(1).max(40).default(30),
  processingFee: plainText(0, 60).default(''),
  active: z.boolean().default(true),
});
export type LoanLender = z.output<typeof loanLenderSchema>;

export const DEFAULT_HOME_LOAN = {
  /** Master switch: off hides the loan page, links, buttons and leads form everywhere. */
  enabled: false,
  lenders: [] as LoanLender[],
  ratesCheckedAt: null as string | null,
  exampleRate: 8.5,
};

export const homeLoanSettingsSchema = z.object({
  /** Master switch for the whole home loan feature on the public site. */
  enabled: z.boolean().default(false),
  lenders: z.array(loanLenderSchema).max(20).default([]),
  /** When someone last checked the rates against the banks' own websites (ISO date). */
  ratesCheckedAt: z
    .string()
    .datetime({ offset: true })
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  /** Rate the calculators start at, % a year. */
  exampleRate: z.coerce.number().min(1).max(30).default(8.5),
});

/** Farm property switches. Each place shows only when the main switch is on too. */
export const DEFAULT_FARMS = {
  enabled: true,
  homepage: true,
  menu: true,
  popularSearches: true,
  filters: true,
  postProperty: true,
  listings: true,
};

export const farmSettingsSchema = z.object({
  /** Main switch: off hides every farm place on the public site. Listings are kept. */
  enabled: z.boolean().default(true),
  /** Farms tab in the home search box, and the Farmhouse and Farm land tiles. */
  homepage: z.boolean().default(true),
  /** Buy menu links and the footer link. */
  menu: z.boolean().default(true),
  /** Farm links in the home page popular searches. */
  popularSearches: z.boolean().default(true),
  /** Farm types and farm filters in search. */
  filters: z.boolean().default(true),
  /** Farmhouse and Farm Land in Post Property. */
  postProperty: z.boolean().default(true),
  /** Farm listing pages, search results and sitemap. */
  listings: z.boolean().default(true),
});
export type FarmSettings = z.output<typeof farmSettingsSchema>;

/** Is one farm place switched on? The main switch must be on as well. */
export const farmOn = (
  farms: Partial<FarmSettings> | null | undefined,
  place: Exclude<keyof FarmSettings, 'enabled'>,
): boolean => {
  const f = { ...DEFAULT_FARMS, ...(farms ?? {}) };
  return f.enabled && f[place];
};
export const siteSectionsSchema = z.object(
  Object.fromEntries(SITE_SECTIONS.map((k) => [k, z.boolean().default(true)])) as {
    [K in (typeof SITE_SECTIONS)[number]]: z.ZodDefault<z.ZodBoolean>;
  },
);

/** Indian GST number: 2 digit state code, PAN, entity number, Z, check digit. */
export const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const siteSettingsSchema = z.object({
  businessName: plainText(2, 80),
  tagline: plainText(0, 80),
  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{7,14}$/, 'Use international format, e.g. +919521750202'),
  whatsapp: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{7,14}$/, 'Use international format'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .max(120)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  address: z
    .object({
      line1: plainText(0, 120).default(''),
      line2: plainText(0, 120).default(''),
      city: plainText(0, 60).default(''),
      state: plainText(0, 60).default(''),
      pincode: z.string().trim().max(6).default(''),
    })
    .default({ line1: '', line2: '', city: '', state: '', pincode: '' }),
  showAddress: z.boolean().default(false),
  businessHours: plainText(0, 120).default(''),
  social: z
    .object({
      facebook: optionalUrl,
      instagram: optionalUrl,
      linkedin: optionalUrl,
      youtube: optionalUrl,
      x: optionalUrl,
    })
    .default({
      facebook: undefined,
      instagram: undefined,
      linkedin: undefined,
      youtube: undefined,
      x: undefined,
    }),
  home: z.object({
    heroHeadline: plainText(5, 90),
    heroSubheadline: plainText(5, 220),
    heroImageUrl: optionalUrl,
    showRecent: z.boolean().default(true),
    showFeatured: z.boolean().default(true),
    banners: z.array(homeBannerSchema).max(12).default([]),
  }),
  allowInternationalEnquiries: z.boolean().default(false),
  featurePrices: z
    .object({
      days7: z.coerce.number().int().min(1).max(100000),
      days30: z.coerce.number().int().min(1).max(100000),
    })
    .default({ days7: 49, days30: 99 }),
  /** First-month offer on monthly plans (needs auto-renew). */
  planOffer: z
    .object({
      enabled: z.boolean(),
      price: z.coerce.number().int().min(1).max(100000),
      months: z.coerce.number().int().min(1).max(12),
    })
    .default({ ...DEFAULT_PLAN_OFFER }),
  /** Business details printed on payment invoices. With a GSTIN the invoice shows GST. */
  invoice: z
    .object({
      legalName: plainText(0, 120).default(''),
      gstin: z
        .string()
        .trim()
        .toUpperCase()
        .regex(GSTIN_RE, 'Enter a valid 15 character GSTIN')
        .optional()
        .or(z.literal('').transform(() => undefined)),
      address: plainText(0, 300).default(''),
      state: plainText(0, 60).default('Rajasthan'),
      sacCode: z
        .string()
        .trim()
        .regex(/^\d{0,8}$/, 'SAC code is numbers only')
        .default(''),
    })
    .default({ legalName: '', address: '', state: 'Rajasthan', sacCode: '' }),
  enquiryNotificationEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .max(120)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  homeLoan: homeLoanSettingsSchema.default(DEFAULT_HOME_LOAN),
  farms: farmSettingsSchema.default(DEFAULT_FARMS),
  /** Admin → Settings → Site sections: each switch shows or hides a part of the site. */
  sections: siteSectionsSchema.default(DEFAULT_SITE_SECTIONS),
  /** What a switched-off section's pages do: redirect (default, kinder to SEO) or 404. */
  sectionOffAction: z.enum(SECTION_OFF_ACTIONS).default('redirect'),
});
export type SiteSettingsInput = z.input<typeof siteSettingsSchema>;
export const siteSettingsUpdateSchema = siteSettingsSchema.partial();

/* ------------------------------------------------------------------ */
/* Reports                                                             */
/* ------------------------------------------------------------------ */

export const reportCreateSchema = z.object({
  propertyId: objectIdSchema,
  reason: z.enum(REPORT_REASONS),
  details: plainText(0, 1000).default(''),
  website: honeypot,
});
export type ReportCreateInput = z.input<typeof reportCreateSchema>;

export const reportUpdateSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  note: plainText(0, 1000).optional(),
});

export const adminReportQuerySchema = z.object({
  status: queryEnum(REPORT_STATUSES),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 100).transform((v) => v ?? 20),
});

/* ------------------------------------------------------------------ */
/* New projects                                                        */
/* ------------------------------------------------------------------ */

export const projectConfigurationSchema = z
  .object({
    unitType: z.enum(PROJECT_UNIT_TYPES),
    /** null for plots and commercial units. */
    bedrooms: count(10).nullable().optional(),
    /** Saleable range for this configuration, in sq ft. */
    minAreaSqft: z.number().int().positive().max(1_000_000),
    maxAreaSqft: z.number().int().positive().max(1_000_000),
    minPrice: money.min(1, 'Price is required'),
    maxPrice: money.min(1, 'Price is required'),
    floorPlanUrl: imageUrl.optional().or(z.literal('').transform(() => undefined)),
  })
  .refine((c) => c.minAreaSqft <= c.maxAreaSqft, {
    path: ['maxAreaSqft'],
    message: 'Largest area must be at least the smallest',
  })
  .refine((c) => c.minPrice <= c.maxPrice, {
    path: ['maxPrice'],
    message: 'Highest price must be at least the lowest',
  });
export type ProjectConfiguration = z.output<typeof projectConfigurationSchema>;

const projectFields = {
  name: plainText(3, 100),
  description: plainText(30, 6000),
  highlights: z.array(plainText(2, 140)).max(12).default([]),
  citySlug: slug,
  localitySlug: slug,
  address: plainText(0, 200).default(''),
  location: geoPointSchema.nullable().optional(),
  stage: z.enum(PROJECT_STAGES),
  launchDate: z.coerce.date().nullable().optional(),
  possessionDate: z.coerce.date().nullable().optional(),
  reraId: plainText(0, 60).optional(),
  totalUnits: count(100_000).nullable().optional(),
  totalTowers: count(500).nullable().optional(),
  landAreaAcres: z.number().min(0).max(100_000).nullable().optional(),
  configurations: z.array(projectConfigurationSchema).min(1, 'Add at least one unit type').max(20),
  amenities: z.array(z.enum(AMENITIES)).max(AMENITIES.length).default([]),
  images: z.array(propertyImageSchema).max(30).default([]),
  coverImageIndex: z.number().int().min(0).default(0),
  brochureUrl: z
    .string()
    .trim()
    .max(1000)
    .regex(/^https:\/\/[^\s]+$/, 'Brochure link must be HTTPS')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  videoUrl: videoUrl.optional().or(z.literal('').transform(() => undefined)),
};

/** What a builder may submit. */
export const projectCreateSchema = z
  .object({ ...projectFields, status: z.enum(['draft', 'pending']).default('draft') })
  .strict();
export type ProjectCreateInput = z.input<typeof projectCreateSchema>;
export type ProjectCreate = z.output<typeof projectCreateSchema>;
export const projectUpdateSchema = z
  .object({ ...projectFields, status: z.enum(['draft', 'pending']) })
  .partial()
  .strict();
export type ProjectUpdate = z.output<typeof projectUpdateSchema>;

export const adminProjectUpdateSchema = z
  .object({
    ...projectFields,
    featured: z.boolean(),
    slug,
    seoTitle: plainText(0, 70),
    seoDescription: plainText(0, 170),
  })
  .partial()
  .strict();

export const projectStatusChangeSchema = z.object({
  status: z.enum(PROJECT_STATUSES),
  note: plainText(0, 1000).optional(),
});

export const projectSearchSchema = z.object({
  city: querySlug,
  locality: querySlug,
  stage: queryEnum(PROJECT_STAGES),
  unitType: queryEnum(PROJECT_UNIT_TYPES),
  bedrooms: queryNumber(0, 10),
  maxPrice: queryNumber(0, MAX_MONEY_INR),
  builder: z
    .string()
    .optional()
    .transform((v) => (v && /^[a-f0-9]{24}$/i.test(v) ? v : undefined)),
  page: queryNumber(1, 1000).transform((v) => v ?? 1),
  limit: queryNumber(1, PAGE_SIZE_MAX).transform((v) => v ?? PAGE_SIZE_DEFAULT),
});
export type ProjectSearch = z.output<typeof projectSearchSchema>;

export const adminProjectQuerySchema = z.object({
  status: queryEnum(PROJECT_STATUSES),
  q: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim().slice(0, 80) || undefined : undefined)),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 100).transform((v) => v ?? 20),
});

/* ------------------------------------------------------------------ */
/* Uploads                                                             */
/* ------------------------------------------------------------------ */

export const imageReorderSchema = z.object({
  images: z.array(propertyImageSchema).max(30),
  coverImageIndex: z.number().int().min(0).default(0),
});

/* ------------------------------------------------------------------ */
/* Blog                                                                */
/* ------------------------------------------------------------------ */

export const blogCoverSchema = z.object({
  url: imageUrl,
  publicId: z.string().max(300).optional(),
  alt: plainText(0, 160).default(''),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

export const blogPostCreateSchema = z.object({
  title: plainText(5, 140),
  slug: slug.optional(),
  /** Short summary shown on cards and used as the meta description when none is set. */
  excerpt: plainText(0, 300).default(''),
  /**
   * Markdown. Raw HTML is never rendered by the website, so angle brackets are kept
   * (they are needed for quotes and comparisons) without any risk of markup injection.
   */
  content: z.string().trim().min(20, 'Write at least a few lines').max(100_000),
  coverImage: blogCoverSchema.nullable().default(null),
  category: z.enum(BLOG_CATEGORIES).default('buying'),
  tags: z
    .array(
      z
        .string()
        .trim()
        .toLowerCase()
        .min(2)
        .max(40)
        .transform((s) => s.replace(/[<>]/g, '')),
    )
    .max(10)
    .default([])
    .transform((t) => [...new Set(t)]),
  authorName: plainText(0, 80).default(''),
  status: z.enum(BLOG_STATUSES).default('draft'),
  featured: z.boolean().default(false),
  seoTitle: plainText(0, 70).optional(),
  seoDescription: plainText(0, 170).optional(),
});
export const blogPostUpdateSchema = blogPostCreateSchema.partial().strict();
export type BlogPostInput = z.output<typeof blogPostCreateSchema>;

export const blogSearchSchema = z.object({
  category: queryEnum(BLOG_CATEGORIES),
  tag: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim().toLowerCase().slice(0, 40) || undefined : undefined)),
  page: queryNumber(1, 1000).transform((v) => v ?? 1),
  limit: queryNumber(1, PAGE_SIZE_MAX).transform((v) => v ?? PAGE_SIZE_DEFAULT),
});
export type BlogSearch = z.output<typeof blogSearchSchema>;

const readerId = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/, 'Invalid id');

/** Reading beacon from the article page. Values are cumulative for the tab session. */
export const blogReadSchema = z.object({
  sessionId: readerId,
  visitorId: readerId,
  /** Active reading seconds so far; capped at an hour so a forgotten tab can't skew averages. */
  seconds: z
    .number()
    .finite()
    .min(0)
    .max(86_400)
    .transform((v) => Math.min(Math.round(v), 3600)),
  /** Furthest point of the article reached, 0-100. */
  scroll: z
    .number()
    .finite()
    .min(0)
    .max(100)
    .transform((v) => Math.round(v)),
  referrer: z.string().max(1000).optional(),
});
export type BlogReadInput = z.output<typeof blogReadSchema>;

export const blogAnalyticsQuerySchema = z.object({
  days: queryNumber(1, 365).transform((v) => v ?? 30),
});

export const adminBlogQuerySchema = z.object({
  status: queryEnum(BLOG_STATUSES),
  category: queryEnum(BLOG_CATEGORIES),
  q: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim().slice(0, 80) || undefined : undefined)),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 100).transform((v) => v ?? 20),
});

/* ------------------------------------------------------------------ */
/* Admin panel: team, activity, charts, visits, verification, plans    */
/* ------------------------------------------------------------------ */

export const teamCreateSchema = z.object({
  name: plainText(2, 80),
  email,
  password: passwordPolicy,
  role: z.enum(TEAM_ROLES),
});
export type TeamCreateInput = z.input<typeof teamCreateSchema>;

export const teamUpdateSchema = z
  .object({
    name: plainText(2, 80),
    role: z.enum(TEAM_ROLES),
    active: z.boolean(),
  })
  .partial()
  .strict();

/** A Super Admin setting someone else's password (team member or website user). */
export const setPasswordSchema = z.object({ password: passwordPolicy });
export const setUserPasswordSchema = z.object({ password: userPasswordPolicy });

export const activityQuerySchema = z.object({
  actor: z
    .string()
    .optional()
    .transform((v) => (v && /^[a-f0-9]{24}$/i.test(v) ? v : undefined)),
  entity: z
    .string()
    .optional()
    .transform((v) => (v && /^[a-z-]{2,30}$/.test(v) ? v : undefined)),
  from: z.coerce.date().optional().catch(undefined),
  to: z.coerce.date().optional().catch(undefined),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 100).transform((v) => v ?? 30),
});

export const dashboardChartsQuerySchema = z.object({
  days: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => {
      const n = Number(v);
      return n === 1 || n === 7 || n === 90 ? n : 30;
    }),
});

/** "me", "none" or a team member id. */
const assigneeQuery = z
  .string()
  .optional()
  .transform((v) =>
    v === 'me' || v === 'none' || (v && /^[a-f0-9]{24}$/i.test(v)) ? v : undefined,
  );

export const leadAssignSchema = z.object({ adminId: objectIdSchema.nullable() });

export const siteVisitCreateSchema = z.object({
  enquiryId: objectIdSchema.optional(),
  propertyId: objectIdSchema.optional(),
  name: plainText(2, 80),
  phone: phoneInput,
  scheduledAt: z.coerce.date(),
  assignedAdminId: objectIdSchema.nullable().optional(),
  note: plainText(0, 1000).optional(),
});
export type SiteVisitCreateInput = z.input<typeof siteVisitCreateSchema>;

export const siteVisitUpdateSchema = z
  .object({
    scheduledAt: z.coerce.date(),
    status: z.enum(SITE_VISIT_STATUSES),
    assignedAdminId: objectIdSchema.nullable(),
    outcome: plainText(0, 1000),
    note: plainText(1, 1000),
  })
  .partial()
  .strict();

export const siteVisitQuerySchema = z.object({
  from: z.coerce.date().optional().catch(undefined),
  to: z.coerce.date().optional().catch(undefined),
  status: queryEnum(SITE_VISIT_STATUSES),
  assignee: assigneeQuery,
  enquiryId: z
    .string()
    .optional()
    .transform((v) => (v && /^[a-f0-9]{24}$/i.test(v) ? v : undefined)),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 500).transform((v) => v ?? 100),
});

export const verificationDecisionSchema = z.object({
  decision: z.enum(['verified', 'rejected', 'unverified']),
  note: plainText(0, 1000).optional(),
});

export const verificationQuerySchema = z.object({
  status: queryEnum(VERIFICATION_STATUSES),
  role: queryEnum(['agent', 'builder'] as const),
  q: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim().slice(0, 80) || undefined : undefined)),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 100).transform((v) => v ?? 20),
});

export const featureListingSchema = z.object({
  /** 0 removes the listing from featured. */
  days: z.union([z.literal(0), ...FEATURE_DAYS.map((d) => z.literal(d))]),
});

const planFields = {
  name: plainText(2, 60),
  description: plainText(0, 300),
  /** Rupees, GST included. 0 = the free plan, on by itself for users without a paid plan. */
  price: z.number().int().min(0).max(10_000_000),
  /** Optional cut price shown struck through. 0 means none. */
  mrp: z.number().int().min(0).max(10_000_000),
  durationDays: z.number().int().min(1).max(730),
  listingLimit: z.number().int().min(1).max(10_000),
  featuredListings: z.number().int().min(0).max(1000),
  /** How long each featured listing stays featured. */
  featuredDays: z.number().int().min(1).max(90),
  /** Leads with contact details per plan period. 0 means no limit. */
  leadLimit: z.number().int().min(0).max(100_000),
  /** Position on search: 0 Normal, 1 High, 2 Higher, 3 Top (see SEARCH_RANKS). */
  searchRank: z
    .number()
    .int()
    .min(0)
    .max(SEARCH_RANKS.length - 1),
  /** Premium Partner badge on the poster's listings and profile. */
  partnerBadge: z.boolean(),
  /** Listings move back to the top every N days. 0 means off. */
  autoRefreshDays: z.union(AUTO_REFRESH_DAYS.map((d) => z.literal(d))),
  /** Shown as "Most chosen" in the plans popup. Only one plan at a time. */
  recommended: z.boolean(),
  /** First month offer (Plans & payments) applies to this plan. */
  offerOn: z.boolean(),
  roles: z.array(z.enum(LISTING_ROLES)).min(1),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(1000),
};

export const planSchema = z.object({
  ...planFields,
  description: planFields.description.default(''),
  mrp: planFields.mrp.default(0),
  featuredListings: planFields.featuredListings.default(0),
  featuredDays: planFields.featuredDays.default(7),
  leadLimit: planFields.leadLimit.default(0),
  searchRank: planFields.searchRank.default(0),
  partnerBadge: planFields.partnerBadge.default(false),
  autoRefreshDays: planFields.autoRefreshDays.default(0),
  recommended: planFields.recommended.default(false),
  offerOn: planFields.offerOn.default(true),
  active: planFields.active.default(true),
  sortOrder: planFields.sortOrder.default(0),
});
export type PlanInput = z.input<typeof planSchema>;
/** No defaults here: a partial update must only change the fields it sends. */
export const planUpdateSchema = z.object(planFields).partial().strict();

/** Pay to feature one live listing: 7 days (₹49) or 30 days (₹99). */
export const featureAddonSchema = z.object({
  days: z.union([z.literal(7), z.literal(30)]),
});

export const manualFeatureSchema = z.object({
  propertyId: objectIdSchema,
  days: z.union([z.literal(7), z.literal(30)]),
  amount: z.number().int().min(0).max(100_000).optional(),
  reference: plainText(0, 120).default(''),
});

export const manualPaymentSchema = z.object({
  userId: objectIdSchema,
  planId: objectIdSchema,
  amount: z.number().int().min(0).max(10_000_000),
  reference: plainText(0, 120).default(''),
  note: plainText(0, 500).default(''),
});

export const paymentQuerySchema = z.object({
  status: queryEnum(PAYMENT_STATUSES),
  q: z
    .string()
    .optional()
    .transform((v) => (v ? v.trim().slice(0, 80) || undefined : undefined)),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 100).transform((v) => v ?? 20),
});

export const autopayVerifySchema = z.object({
  subscriptionId: z.string().trim().min(5).max(64),
  paymentId: z.string().trim().min(5).max(64),
  signature: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, 'Invalid signature'),
});

export const paymentVerifySchema = z.object({
  orderId: z.string().trim().min(5).max(64),
  paymentId: z.string().trim().min(5).max(64),
  signature: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{64}$/i, 'Invalid signature'),
});

export const alertSettingsSchema = z.object({
  emails: z.array(email).max(10).default([]),
  /** International format, e.g. +919521750202. */
  whatsappNumbers: z
    .array(
      z
        .string()
        .trim()
        .regex(/^\+[1-9]\d{7,14}$/, 'Use international format, e.g. +919521750202'),
    )
    .max(10)
    .default([]),
  events: z
    .object(
      Object.fromEntries(ALERT_EVENTS.map((e) => [e, z.boolean().default(true)])) as Record<
        AlertEvent,
        z.ZodDefault<z.ZodBoolean>
      >,
    )
    .default(Object.fromEntries(ALERT_EVENTS.map((e) => [e, true])) as Record<AlertEvent, boolean>),
});
export const alertSettingsUpdateSchema = alertSettingsSchema.partial();

export const notificationReadSchema = z.object({
  ids: z.array(objectIdSchema).max(200).optional(),
  all: z.boolean().optional(),
});

/* ---------------- Help & support ---------------- */

const supportImages = z
  .array(
    // Uploaded image URLs: full https links (Cloudinary) or local /uploads/ paths.
    z
      .string()
      .trim()
      .max(1000)
      .regex(/^(https?:\/\/|\/uploads\/)[^\s"'<>]+$/, 'Invalid image'),
  )
  .max(SUPPORT_MAX_IMAGES)
  .default([]);

export const supportTicketCreateSchema = z
  .object({
    topic: z.enum(SUPPORT_TOPICS).nullable().optional(),
    message: plainText(0, 2000).optional().default(''),
    propertyId: objectIdSchema.nullable().optional(),
    images: supportImages,
  })
  .refine((v) => Boolean(v.topic) || v.message.length >= 5, {
    message: 'Choose a topic or write at least a few words',
    path: ['message'],
  });
export type SupportTicketCreateInput = z.input<typeof supportTicketCreateSchema>;

export const supportReplySchema = z.object({
  message: plainText(1, 2000),
  images: supportImages,
});

export const adminSupportReplySchema = z
  .object({
    message: plainText(0, 2000).optional().default(''),
    status: z.enum(SUPPORT_STATUSES).optional(),
  })
  .refine((v) => v.message.length > 0 || Boolean(v.status), {
    message: 'Write a reply or change the status',
    path: ['message'],
  });

export const adminSupportQuerySchema = z.object({
  role: queryEnum(USER_ROLES),
  status: queryEnum(SUPPORT_STATUSES),
  topic: queryEnum(SUPPORT_TOPICS),
  q: z
    .string()
    .trim()
    .max(80)
    .optional()
    .catch(undefined)
    .transform((v) => v || undefined),
  page: queryNumber(1, 10_000).transform((v) => v ?? 1),
  limit: queryNumber(1, 100).transform((v) => v ?? 30),
});

/* ------------------------------------------------------------------ */
/* User journey & acquisition tracking                                 */
/* ------------------------------------------------------------------ */

export const journeyEventSchema = z.object({
  sessionId: z.string().trim().min(6).max(64),
  visitorId: z.string().trim().min(6).max(64),
  source: z.enum(['invite', 'search', 'direct', 'social', 'other']),
  inviteCode: z.string().trim().max(64).optional(),
  searchEngine: z.string().trim().max(64).optional(),
  flow: z.enum(['signup', 'listing', 'browse']),
  step: z.string().trim().min(1).max(64),
  stepIndex: z.number().int().min(0).max(20),
  totalSteps: z.number().int().min(1).max(20),
  completed: z.boolean().optional(),
  path: z.string().trim().max(500).optional(),
  referrer: z.string().trim().max(1000).optional(),
});
export type JourneyEventInput = z.output<typeof journeyEventSchema>;

export const journeyAnalyticsQuerySchema = z.object({
  days: queryNumber(1, 365).transform((v) => v ?? 30),
  source: z
    .enum(['all', 'invite', 'search', 'direct', 'social', 'other'])
    .optional()
    .default('all'),
  flow: z.enum(['all', 'signup', 'listing', 'browse']).optional().default('all'),
});
