import { Schema, model, type InferSchemaType, type HydratedDocument } from 'mongoose';
import {
  ADMIN_ROLES,
  ENQUIRY_STATUSES,
  ENQUIRY_TYPES,
  LOAN_EMPLOYMENT,
  LOAN_PURPOSES,
  LOAN_STAGES,
  FAQ_CATEGORIES,
  LANDMARK_KINDS,
  REPORT_REASONS,
  REPORT_STATUSES,
} from '@nexus/shared';

/* ---------------- Admin ---------------- */
const adminSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ADMIN_ROLES, default: 'admin' },
    active: { type: Boolean, default: true },
    /** Incremented on password change or "sign out everywhere" — invalidates existing sessions. */
    tokenVersion: { type: Number, default: 0 },
    failedLogins: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    lastLoginAt: Date,
  },
  { timestamps: true },
);
adminSchema.index({ email: 1 }, { unique: true });
export type AdminDoc = HydratedDocument<InferSchemaType<typeof adminSchema>>;
export const Admin = model('Admin', adminSchema);

/* ---------------- Notes (shared sub-doc) ---------------- */
const noteSchema = new Schema(
  {
    text: { type: String, required: true, maxlength: 2000 },
    by: { type: String, required: true },
    at: { type: Date, default: () => new Date() },
  },
  { _id: false },
);

/* ---------------- Enquiry ---------------- */
const enquirySchema = new Schema(
  {
    leadId: { type: String, required: true },
    type: { type: String, enum: ENQUIRY_TYPES, default: 'general' },
    name: { type: String, required: true, maxlength: 80 },
    phone: { type: String, required: true, maxlength: 20 },
    email: { type: String, maxlength: 120, default: null },
    message: { type: String, default: '', maxlength: 2000 },
    property: { type: Schema.Types.ObjectId, ref: 'Property', default: null },
    /** Snapshot so the lead still makes sense if the listing is later deleted. */
    propertySnapshot: {
      title: String,
      slug: String,
    },
    /** Enquiries from a new-project page go to the builder. */
    project: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    projectSnapshot: { name: String, slug: String },
    sourcePage: { type: String, maxlength: 300, default: null },
    preferredContactTime: { type: String, maxlength: 60, default: null },
    status: { type: String, enum: ENQUIRY_STATUSES, default: 'new' },
    followUpAt: { type: Date, default: null },
    assignedTo: { type: String, maxlength: 80, default: null },
    /** Team member working this lead. */
    assignedAdmin: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    assignedAt: { type: Date, default: null },
    /** First time the lead moved past "new"; used for response-time numbers. */
    contactedAt: { type: Date, default: null },
    notes: { type: [noteSchema], default: [] },
    consentAt: { type: Date, required: true },
    consentText: { type: String, maxlength: 300 },
    /** Hashed client IP (never the raw IP) for abuse investigation. */
    ipHash: { type: String, maxlength: 64 },
    userAgent: { type: String, maxlength: 300 },
    spamScore: { type: Number, default: 0 },
    /** The signed-in visitor who sent it, if any. */
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    /** The user who posted the listing, if any — they see this lead in their dashboard. */
    listingOwner: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    seenByOwner: { type: Boolean, default: false },
    /** Over the owner's free lead limit: contact details stay hidden until they take a plan. */
    lockedForOwner: { type: Boolean, default: false },
    /** Home loan leads only. NEXUS is not a lender; the team passes the lead to a bank. */
    loan: {
      type: new Schema(
        {
          amount: { type: Number, required: true },
          monthlyIncome: { type: Number, default: null },
          employment: { type: String, enum: LOAN_EMPLOYMENT, required: true },
          purpose: { type: String, enum: LOAN_PURPOSES, required: true },
          lender: { type: String, maxlength: 80, default: null },
          stage: { type: String, enum: LOAN_STAGES, default: 'new' },
          bank: { type: String, maxlength: 80, default: null },
          sentToBankAt: { type: Date, default: null },
        },
        { _id: false },
      ),
      default: null,
    },
  },
  { timestamps: true },
);
enquirySchema.index({ leadId: 1 }, { unique: true });
enquirySchema.index({ status: 1, createdAt: -1 });
enquirySchema.index({ property: 1, createdAt: -1 });
enquirySchema.index({ followUpAt: 1, status: 1 });
enquirySchema.index({ phone: 1, createdAt: -1 });
enquirySchema.index({ listingOwner: 1, createdAt: -1 });
enquirySchema.index({ user: 1, createdAt: -1 });
enquirySchema.index({ project: 1, createdAt: -1 });
enquirySchema.index({ assignedAdmin: 1, status: 1, createdAt: -1 });
enquirySchema.index({ type: 1, createdAt: -1 });
export const Enquiry = model('Enquiry', enquirySchema);

/* ---------------- Locations ---------------- */
/** Plain lat/lng pair (not GeoJSON); used for map centres and landmarks. */
const pointSchema = new Schema(
  { lat: { type: Number, required: true }, lng: { type: Number, required: true } },
  { _id: false },
);

/** Buy or Rent page copy for a city or locality; see dealSeoSchema in @nexus/shared. */
const dealSeoSchema = new Schema(
  {
    title: { type: String, maxlength: 70 },
    description: { type: String, maxlength: 170 },
    h1: { type: String, maxlength: 90 },
    intro: { type: String, maxlength: 3000 },
  },
  { _id: false },
);

const localitySchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    slug: { type: String, required: true, lowercase: true, maxlength: 100 },
    active: { type: Boolean, default: true },
    intro: { type: String, default: '', maxlength: 3000 },
    seoTitle: { type: String, maxlength: 70 },
    seoDescription: { type: String, maxlength: 170 },
    buySeo: { type: dealSeoSchema, default: undefined },
    rentSeo: { type: dealSeoSchema, default: undefined },
    center: { type: pointSchema, default: null },
    highlights: { type: [String], default: [] },
    landmarks: {
      type: [
        new Schema(
          {
            name: { type: String, required: true, maxlength: 80 },
            kind: { type: String, enum: LANDMARK_KINDS, required: true },
            location: { type: pointSchema, default: null },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { _id: false },
);

const citySchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 60 },
    slug: { type: String, required: true, lowercase: true, maxlength: 100 },
    state: { type: String, required: true, maxlength: 60 },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    intro: { type: String, default: '', maxlength: 4000 },
    seoTitle: { type: String, maxlength: 70 },
    seoDescription: { type: String, maxlength: 170 },
    buySeo: { type: dealSeoSchema, default: undefined },
    rentSeo: { type: dealSeoSchema, default: undefined },
    localities: { type: [localitySchema], default: [] },
  },
  { timestamps: true },
);
citySchema.index({ slug: 1 }, { unique: true });
citySchema.index({ active: 1, sortOrder: 1 });
export const City = model('City', citySchema);

/* ---------------- FAQ ---------------- */
const faqSchema = new Schema(
  {
    question: { type: String, required: true, maxlength: 200 },
    answer: { type: String, required: true, maxlength: 3000 },
    category: { type: String, enum: FAQ_CATEGORIES, default: 'general' },
    sortOrder: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
    showOnHome: { type: Boolean, default: false },
  },
  { timestamps: true },
);
faqSchema.index({ published: 1, category: 1, sortOrder: 1 });
export const Faq = model('Faq', faqSchema);

/* ---------------- Site settings (singleton) ---------------- */
const siteSettingsSchema = new Schema(
  {
    key: { type: String, default: 'site', immutable: true },
    data: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false },
);
siteSettingsSchema.index({ key: 1 }, { unique: true });
export const SiteSettings = model('SiteSettings', siteSettingsSchema);

/* ---------------- Slug redirects ---------------- */
const slugRedirectSchema = new Schema(
  {
    fromSlug: { type: String, required: true },
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
  },
  { timestamps: true },
);
slugRedirectSchema.index({ fromSlug: 1 }, { unique: true });
export const SlugRedirect = model('SlugRedirect', slugRedirectSchema);

/* ---------------- Audit log ---------------- */
const auditSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    actorEmail: { type: String },
    action: { type: String, required: true },
    entity: { type: String, required: true },
    entityId: { type: String },
    summary: { type: String, maxlength: 500 },
    ipHash: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditSchema.index({ createdAt: -1 });
auditSchema.index({ entity: 1, entityId: 1, createdAt: -1 });
auditSchema.index({ actor: 1, createdAt: -1 });
export const AuditLog = model('AuditLog', auditSchema);

/* ---------------- Counters (for human-readable lead IDs) ---------------- */
const counterSchema = new Schema({ _id: { type: String }, seq: { type: Number, default: 0 } });
export const Counter = model('Counter', counterSchema);

/* ---------------- Listing reports ---------------- */
const reportSchema = new Schema(
  {
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    propertySnapshot: { title: String, slug: String },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    details: { type: String, default: '', maxlength: 1000 },
    status: { type: String, enum: REPORT_STATUSES, default: 'open' },
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reporterName: { type: String, maxlength: 80, default: null },
    ipHash: { type: String, maxlength: 64 },
    note: { type: String, maxlength: 1000, default: null },
    resolvedBy: { type: String, default: null },
  },
  { timestamps: true },
);
reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ property: 1, ipHash: 1, createdAt: -1 });
export const Report = model('Report', reportSchema);

/* ---------------- Daily listing views (for the poster's dashboard chart) ---------------- */
const propertyViewDaySchema = new Schema(
  {
    property: { type: Schema.Types.ObjectId, ref: 'Property', required: true },
    /** The website user who posted the listing; null for NEXUS team listings. */
    owner: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    /** Calendar day in India time, YYYY-MM-DD. */
    day: { type: String, required: true, maxlength: 10 },
    n: { type: Number, default: 0 },
  },
  { versionKey: false },
);
propertyViewDaySchema.index({ property: 1, day: 1 }, { unique: true });
propertyViewDaySchema.index({ owner: 1, day: 1 });
export const PropertyViewDay = model('PropertyViewDay', propertyViewDaySchema);

/* ---------------- Server error log (500s, crashes, failed jobs) ---------------- */
const errorLogSchema = new Schema(
  {
    fingerprint: { type: String, required: true },
    source: {
      type: String,
      enum: ['request', 'rejection', 'exception', 'job'],
      default: 'request',
    },
    status: { type: Number, default: 500 },
    message: { type: String, maxlength: 1000 },
    stack: { type: String, maxlength: 8000 },
    method: { type: String, maxlength: 10 },
    path: { type: String, maxlength: 300 },
    userId: { type: String },
    ip: { type: String, maxlength: 64 },
    requestId: { type: String, maxlength: 80 },
    count: { type: Number, default: 1 },
    firstSeen: { type: Date, default: Date.now },
    lastSeen: { type: Date, default: Date.now },
    resolved: { type: Boolean, default: false },
  },
  { timestamps: false },
);
errorLogSchema.index({ fingerprint: 1, resolved: 1 });
errorLogSchema.index({ lastSeen: -1 });
// Auto-delete after 90 days.
errorLogSchema.index({ lastSeen: 1 }, { expireAfterSeconds: 90 * 24 * 3600 });
export const ErrorLog = model('ErrorLog', errorLogSchema);
