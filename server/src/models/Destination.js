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

const galleryItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    caption: { type: String, default: '', trim: true },
    altText: { type: String, default: '', trim: true },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const destinationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Destination title is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Destination slug is required'],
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
    content: {
      type: String,
      default: '',
    },
    country: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    region: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    city: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    mapUrl: {
      type: String,
      default: '',
      trim: true,
    },
    bestSeason: {
      type: String,
      default: '',
      trim: true,
    },
    climateNotes: {
      type: String,
      default: '',
      trim: true,
    },
    travelTips: {
      type: String,
      default: '',
      trim: true,
    },
    highlights: [highlightSchema],
    featuredImage: {
      type: String,
      default: '',
    },
    gallery: [galleryItemSchema],
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    order: {
      type: Number,
      default: 0,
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

destinationSchema.index({ status: 1, isDeleted: 1, order: 1 });
destinationSchema.index({ country: 1, region: 1, status: 1, isDeleted: 1 });

export const Destination = mongoose.model('Destination', destinationSchema);
