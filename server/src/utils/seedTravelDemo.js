/**
 * Development-Only Idempotent Sample Travel Seeder
 * ----------------------------------------------------------------------------
 * Creates clearly labeled SAMPLE destinations, package categories, and tour
 * packages for local development and QA only. Never runs automatically in
 * production or on server restart.
 *
 * Usage:
 *   node server/src/utils/seedTravelDemo.js --dry-run
 *   NODE_ENV=development node server/src/utils/seedTravelDemo.js
 */
import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { Destination } from '../models/Destination.js';
import { PackageCategory } from '../models/PackageCategory.js';
import { TravelPackage } from '../models/TravelPackage.js';

dotenv.config();

const isDryRun = process.argv.includes('--dry-run');
const isProd = process.env.NODE_ENV === 'production';

const SAMPLE_CATEGORIES = [
  { name: 'Cultural Tours', slug: 'cultural-tours', description: 'Heritage cities, temples, and local traditions.', icon: 'Landmark', order: 1 },
  { name: 'Trekking & Hiking', slug: 'trekking-hiking', description: 'Guided mountain and scenic trail journeys.', icon: 'Mountain', order: 2 },
  { name: 'Family Holidays', slug: 'family-holidays', description: 'Relaxed multi-day itineraries for families.', icon: 'Users', order: 3 },
];

const SAMPLE_DESTINATIONS = [
  {
    title: '[SAMPLE] Kathmandu Valley',
    slug: 'sample-kathmandu-valley',
    country: 'Nepal',
    region: 'Bagmati',
    city: 'Kathmandu',
    shortDescription: 'Sample destination record for local development. Replace with verified client destination copy.',
    content: '<p><strong>Sample Content:</strong> This placeholder destination is provided for testing the Destinations CMS workflow, media gallery, and package linking.</p>',
    bestSeason: 'October – December, March – May',
    climateNotes: 'Temperate mountain valley climate.',
    travelTips: 'Replace these sample travel tips with verified client guidance before going live.',
    highlights: [
      { title: 'Sample Heritage Highlight', description: 'Editable highlight entry for layout verification.', order: 1 },
    ],
    status: 'published',
    featured: true,
    order: 1,
    seo: {
      title: 'Sample Kathmandu Valley | Travel CMS Demo',
      metaDescription: 'Sample destination page used during local development and QA.',
      robots: 'noindex, nofollow',
    },
  },
  {
    title: '[SAMPLE] Pokhara Lakeside',
    slug: 'sample-pokhara-lakeside',
    country: 'Nepal',
    region: 'Gandaki',
    city: 'Pokhara',
    shortDescription: 'Sample lakeside destination record for local development. Replace with real client details.',
    content: '<p><strong>Sample Content:</strong> Use this record to test region filtering, destination detail views, and multi-stop package links.</p>',
    bestSeason: 'September – November',
    climateNotes: 'Mild lakeside weather with clear seasonal skies.',
    travelTips: 'Update with real logistics and seasonal guidance before publishing to production.',
    highlights: [
      { title: 'Sample Scenic Highlight', description: 'Editable highlight card for testing.', order: 1 },
    ],
    status: 'published',
    featured: true,
    order: 2,
    seo: {
      title: 'Sample Pokhara Lakeside | Travel CMS Demo',
      metaDescription: 'Sample lakeside destination used during local development and QA.',
      robots: 'noindex, nofollow',
    },
  },
];

async function run() {
  if (isProd && !isDryRun) {
    throw new Error('Refusing to seed sample travel data when NODE_ENV=production. Pass --dry-run to preview.');
  }

  console.log(`[TravelDemoSeed] Mode: ${isDryRun ? 'DRY RUN (no writes)' : 'DEVELOPMENT WRITE'}`);
  if (isDryRun) {
    console.log(`[TravelDemoSeed] Would upsert ${SAMPLE_CATEGORIES.length} package categories.`);
    console.log(`[TravelDemoSeed] Would upsert ${SAMPLE_DESTINATIONS.length} sample destinations.`);
    console.log('[TravelDemoSeed] Would upsert 2 sample tour packages linked to sample destinations.');
    return;
  }

  await connectDB();

  for (const cat of SAMPLE_CATEGORIES) {
    await PackageCategory.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: { ...cat, status: 'active', isDeleted: false } },
      { upsert: true, new: true }
    );
  }

  const destMap = new Map();
  for (const dest of SAMPLE_DESTINATIONS) {
    const doc = await Destination.findOneAndUpdate(
      { slug: dest.slug },
      { $setOnInsert: { ...dest, isDeleted: false } },
      { upsert: true, new: true }
    );
    destMap.set(dest.slug, doc);
  }

  const ktm = destMap.get('sample-kathmandu-valley');
  const pkr = destMap.get('sample-pokhara-lakeside');

  const samplePackages = [
    {
      title: '[SAMPLE] 5-Day Valley & Lakeside Overview',
      slug: 'sample-valley-lakeside-overview',
      category: 'Cultural Tours',
      tripStyle: 'Private',
      shortDescription: 'Sample multi-stop tour package for testing itinerary accordions, filters, and enquiry prefill.',
      fullDescription: '<p><strong>Sample Content:</strong> Replace this placeholder trip overview, inclusions, and pricing with verified client package information before publishing publicly.</p>',
      primaryDestination: ktm._id,
      additionalDestinations: [pkr._id],
      durationDays: 5,
      durationNights: 4,
      startingPrice: null, // Intentionally unset so no fake price is displayed
      currency: 'USD',
      priceUnit: 'per person',
      difficulty: 'easy',
      groupSize: { min: 2, max: 12 },
      highlights: [
        { title: 'Sample Cultural Visit', description: 'Placeholder highlight for UI testing.', order: 1 },
      ],
      itinerary: [
        { dayNumber: 1, title: 'Sample Arrival Day', description: '<p>Placeholder itinerary step.</p>', meals: '', accommodation: '' },
        { dayNumber: 2, title: 'Sample City Exploration', description: '<p>Placeholder itinerary step.</p>', meals: '', accommodation: '' },
      ],
      inclusions: ['Sample inclusion item — edit before launch'],
      exclusions: ['Sample exclusion item — edit before launch'],
      departureInfo: 'Sample schedule note — confirm real departures with client.',
      enquiryCtaLabel: 'Plan This Trip',
      status: 'published',
      isFeatured: true,
      order: 1,
      publishedAt: new Date(),
      seo: {
        title: 'Sample 5-Day Tour | Travel CMS Demo',
        metaDescription: 'Sample tour package for local development testing.',
        robots: 'noindex, nofollow',
      },
    },
    {
      title: '[SAMPLE] Draft Lakeside Retreat',
      slug: 'sample-draft-lakeside-retreat',
      category: 'Family Holidays',
      tripStyle: 'Leisure',
      shortDescription: 'Sample DRAFT package verifying drafts never appear on public routes or sitemaps.',
      fullDescription: '<p>This draft package should remain hidden from public pages and APIs.</p>',
      primaryDestination: pkr._id,
      additionalDestinations: [],
      durationDays: 3,
      durationNights: 2,
      startingPrice: null,
      currency: 'USD',
      priceUnit: 'per person',
      difficulty: 'easy',
      status: 'draft',
      isFeatured: false,
      order: 2,
    },
  ];

  for (const pkg of samplePackages) {
    await TravelPackage.findOneAndUpdate(
      { slug: pkg.slug },
      { $setOnInsert: { ...pkg, isDeleted: false } },
      { upsert: true, new: true }
    );
  }

  console.log('[TravelDemoSeed] Sample travel data ready.');
}

if (process.argv[1]?.endsWith('seedTravelDemo.js')) {
  run()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[TravelDemoSeed Error]', err.message);
      process.exit(1);
    });
}
