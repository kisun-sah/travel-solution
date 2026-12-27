import mongoose from 'mongoose';

const seoSubSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    metaDescription: { type: String, default: '' },
    canonicalUrl: { type: String, default: '' },
    robots: { type: String, default: 'index, follow' },
    ogTitle: { type: String, default: '' },
    ogDescription: { type: String, default: '' },
    ogImage: { type: String, default: '' },
    structuredData: { type: String, default: '' },
  },
  { _id: false }
);

const highlightSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const itineraryDaySchema = new mongoose.Schema(
  {
    dayNumber: {
      type: Number,
      required: true,
      min: [1, 'Itinerary day number must be at least 1'],
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    meals: { type: String, default: '', trim: true },
    accommodation: { type: String, default: '', trim: true },
  },
  { _id: true }
);

const galleryItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    caption: { type: String, default: '', trim: true },
    altText: { type: String, default: '', trim: true },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const travelerReviewSchema = new mongoose.Schema(
  {
    travelerName: { type: String, required: true, trim: true },
    travelerOrigin: { type: String, default: '', trim: true },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    quote: { type: String, required: true, trim: true },
    tripDate: { type: String, default: '', trim: true },
    reviewerPhoto: { type: String, default: '', trim: true },
    isFeatured: { type: Boolean, default: false },
  },
  { _id: true }
);

const faqItemSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

export const TRAVEL_PACKAGE_DIFFICULTIES = ['', 'easy', 'moderate', 'challenging', 'extreme'];
export const TRAVEL_PACKAGE_PRICE_UNITS = ['per person', 'per group'];
export const TRAVEL_PACKAGE_STATUSES = ['draft', 'published', 'archived'];

const travelPackageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Package title is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Package slug is required'],
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    shortDescription: {
      type: String,
      default: '',
      trim: true,
    },
    fullDescription: {
      type: String,
      default: '',
    },
    category: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    tripStyle: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    primaryDestination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: [true, 'Primary destination is required'],
      index: true,
    },
    additionalDestinations: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Destination',
      },
    ],
    durationDays: {
      type: Number,
      default: 1,
      min: [1, 'Duration days must be at least 1'],
      index: true,
    },
    durationNights: {
      type: Number,
      default: 0,
      min: [0, 'Duration nights cannot be negative'],
    },
    startingPrice: {
      type: Number,
      default: null,
      min: [0, 'Starting price cannot be negative'],
      index: true,
    },
    currency: {
      type: String,
      default: 'USD',
      trim: true,
      uppercase: true,
    },
    priceUnit: {
      type: String,
      enum: TRAVEL_PACKAGE_PRICE_UNITS,
      default: 'per person',
    },
    groupSize: {
      min: {
        type: Number,
        default: null,
        min: [1, 'Minimum group size must be at least 1'],
      },
      max: {
        type: Number,
        default: null,
        min: [1, 'Maximum group size must be at least 1'],
      },
    },
    difficulty: {
      type: String,
      enum: TRAVEL_PACKAGE_DIFFICULTIES,
      default: '',
      index: true,
    },
    highlights: [highlightSchema],
    itinerary: [itineraryDaySchema],
    inclusions: [{ type: String, trim: true }],
    exclusions: [{ type: String, trim: true }],
    departureInfo: {
      type: String,
      default: '',
      trim: true,
    },
    featuredImage: {
      type: String,
      default: '',
      trim: true,
    },
    gallery: [galleryItemSchema],
    reviews: [travelerReviewSchema],
    faqs: [faqItemSchema],
    enquiryCtaLabel: {
      type: String,
      default: 'Enquire About This Package',
      trim: true,
    },
    status: {
      type: String,
      enum: TRAVEL_PACKAGE_STATUSES,
      default: 'draft',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
    publishedAt: {
      type: Date,
      default: null,
      index: true,
    },
    seo: {
      type: seoSubSchema,
      default: () => ({}),
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedOriginalSlug: {
      type: String,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

travelPackageSchema.index({ status: 1, isDeleted: 1, primaryDestination: 1, order: 1 });
travelPackageSchema.index({ status: 1, isDeleted: 1, category: 1, startingPrice: 1 });
travelPackageSchema.index({ isFeatured: 1, status: 1, isDeleted: 1 });

export const TravelPackage = mongoose.model('TravelPackage', travelPackageSchema);
