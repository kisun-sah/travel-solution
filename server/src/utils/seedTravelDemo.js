/**
 * Travel Solution CMS — Complete Centralized Idempotent Demo Seeder
 * ----------------------------------------------------------------------------
 * Populates the entire Travel Solution website using existing Mongoose models:
 *   categories, destinations, packages, blogs, guides, about, sliders, popup,
 *   testimonials, team, partners, faqs, enquiries, settings, navigation
 *
 * Safety Guarantees:
 *   - Refuses to write when NODE_ENV === 'production'.
 *   - Refuses to write unless mongoose.connection.name === 'travel_solution'.
 *   - Uses idempotent upserts by stable slug/title/key — never duplicates.
 *   - Never drops collections, never deletes unrelated records, never logs secrets.
 *   - Never sends emails, SMS, or external notifications.
 *
 * Usage:
 *   node server/src/utils/seedTravelDemo.js --dry-run
 *   node server/src/utils/seedTravelDemo.js --only=destinations,packages
 *   node server/src/utils/seedTravelDemo.js
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { PackageCategory } from '../models/PackageCategory.js';
import { Destination } from '../models/Destination.js';
import { TravelPackage } from '../models/TravelPackage.js';
import { BlogPost } from '../models/BlogPost.js';
import { Page } from '../models/Page.js';
import { Slider } from '../models/Slider.js';
import { Popup } from '../models/Popup.js';
import { Testimonial } from '../models/Testimonial.js';
import { TeamMember } from '../models/TeamMember.js';
import { Partner } from '../models/Partner.js';
import { FAQ } from '../models/FAQ.js';
import { ContactSubmission } from '../models/ContactSubmission.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { NavigationMenu } from '../models/NavigationMenu.js';

dotenv.config();

const REQUIRED_DB_NAME = 'travel_solution';
const allowDbArg = process.argv.find((a) => a.startsWith('--allow-db='));
const allowedDbName = allowDbArg ? allowDbArg.slice(11).trim() : REQUIRED_DB_NAME;
const isDryRun = process.argv.includes('--dry-run');
const isProd = process.env.NODE_ENV === 'production';
const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const selectedSections = onlyArg
  ? new Set(onlyArg.slice(7).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))
  : null;

const shouldRun = (name) => !selectedSections || selectedSections.has(name);

// Populate with verified direct HTTPS URLs or /uploads/... paths from Media Library.
// Left blank intentionally inside offline environments so unverified URLs are never seeded.
export const DEMO_IMAGE_MANIFEST = {
  sliders: {},
  partners: {},
};

export const DEMO_CATEGORIES = [
  { name: 'Adventure', slug: 'adventure', description: 'Active trekking, outdoor sports, and mountain journeys.', icon: 'Mountain', order: 1 },
  { name: 'Cultural', slug: 'cultural', description: 'Heritage cities, temples, history, and local traditions.', icon: 'Landmark', order: 2 },
  { name: 'Leisure', slug: 'leisure', description: 'Relaxed tropical escapes, wellness, and scenic retreats.', icon: 'Sun', order: 3 },
  { name: 'Nature & Adventure', slug: 'nature-and-adventure', description: 'Alpine landscapes, scenic rail routes, and outdoor exploration.', icon: 'Compass', order: 4 },
  { name: 'Wildlife Safari', slug: 'wildlife-safari', description: 'National parks, guided game drives, and conservation regions.', icon: 'Binoculars', order: 5 },
];

export const DEMO_DESTINATIONS = [
  {
    title: 'Pokhara, Nepal', slug: 'pokhara-nepal', country: 'Nepal', region: 'Gandaki Province', city: 'Pokhara',
    shortDescription: 'Lakeside adventure hub framed by the Annapurna massif, Phewa Lake, and scenic Himalayan viewpoints.',
    content: '<h2>Discover Pokhara</h2><p>Set beside serene Phewa Lake beneath the snow-capped Annapurna range, Pokhara is Nepal’s gateway for soft adventure, sunrise viewpoints, and relaxed lakeside travel.</p>',
    bestSeason: 'October – December, March – May',
    climateNotes: 'Subtropical valley climate with crisp mountain views in autumn and spring.',
    travelTips: 'Start early for Sarangkot sunrise views. Carry light layers for cool lakeside evenings.',
    highlights: [
      { title: 'Phewa Lake & Tal Barahi', description: 'Wooden boat rides across the lake with Annapurna reflections.', order: 1 },
      { title: 'Sarangkot Sunrise', description: 'Sweeping dawn panoramas across Annapurna South and Machapuchare.', order: 2 },
      { title: 'World Peace Pagoda', description: 'Hilltop stupa overlooking Pokhara valley and lake.', order: 3 },
      { title: 'Devi’s Fall & Gupteshwor Cave', description: 'Dramatic waterfall and sacred limestone cave.', order: 4 },
    ],
    featuredImage: '', gallery: [], status: 'published', featured: true, order: 1,
    seo: { title: 'Pokhara, Nepal Travel Guide | Lakes & Himalayas', metaDescription: 'Explore Pokhara in Gandaki Province, Nepal: Phewa Lake, Sarangkot sunrise, trekking, and tour packages.', robots: 'index, follow' },
  },
  {
    title: 'Kyoto, Japan', slug: 'kyoto-japan', country: 'Japan', region: 'Kansai', city: 'Kyoto',
    shortDescription: 'Japan’s cultural heartland known for historic temples, torii gates, bamboo groves, and tea traditions.',
    content: '<h2>Discover Kyoto</h2><p>For over a millennium Kyoto served as Japan’s imperial capital, preserving thousands of Buddhist temples, Shinto shrines, wooden townhouses, and stroll gardens.</p>',
    bestSeason: 'March – May, October – November',
    climateNotes: 'Four distinct seasons with mild springs and autumns.',
    travelTips: 'Visit Fushimi Inari early to avoid crowds. Use an ICOCA transit card for convenient rail access.',
    highlights: [
      { title: 'Fushimi Inari Taisha', description: 'Thousands of vermilion torii gates winding up Mt. Inari.', order: 1 },
      { title: 'Arashiyama Bamboo Grove', description: 'Atmospheric pathway through soaring green bamboo.', order: 2 },
      { title: 'Kinkaku-ji (Golden Pavilion)', description: 'Gold-leaf Zen pavilion reflected in a tranquil pond.', order: 3 },
      { title: 'Gion & Higashiyama', description: 'Preserved wooden lanes and traditional tea houses.', order: 4 },
    ],
    featuredImage: '', gallery: [], status: 'published', featured: true, order: 2,
    seo: { title: 'Kyoto, Japan Travel Guide | Temples & Heritage', metaDescription: 'Plan your Kyoto trip: Fushimi Inari, Arashiyama, Gion, seasonal travel tips, and cultural tours.', robots: 'index, follow' },
  },
  {
    title: 'Bali, Indonesia', slug: 'bali-indonesia', country: 'Indonesia', region: 'Lesser Sunda Islands', city: 'Ubud & South Bali',
    shortDescription: 'Tropical island sanctuary blending emerald rice terraces, wellness retreats, coral coasts, and Hindu heritage.',
    content: '<h2>Discover Bali</h2><p>Bali balances spiritual calm, lush volcanic interiors, and sun-drenched Indian Ocean beaches from Ubud’s jungle highlands to Uluwatu’s cliffs.</p>',
    bestSeason: 'April – October',
    climateNotes: 'Warm tropical temperatures year-round with bright dry-season skies April–October.',
    travelTips: 'Wear a sarong when entering temples. Allow extra buffer time for road transfers.',
    highlights: [
      { title: 'Tegallalang Rice Terraces', description: 'Emerald paddies shaped by Bali’s ancient subak irrigation.', order: 1 },
      { title: 'Uluwatu Cliff Temple', description: 'Clifftop sea temple overlooking Indian Ocean sunsets.', order: 2 },
      { title: 'Ubud Wellness & Arts', description: 'Yoga studios, artisan markets, and jungle retreats.', order: 3 },
      { title: 'Nusa Coastlines', description: 'Clear turquoise bays and cliffside viewpoints.', order: 4 },
    ],
    featuredImage: '', gallery: [], status: 'published', featured: true, order: 3,
    seo: { title: 'Bali, Indonesia Travel Guide | Beaches & Wellness', metaDescription: 'Explore Bali: Ubud rice terraces, Uluwatu sunsets, tropical beaches, and leisure tour packages.', robots: 'index, follow' },
  },
  {
    title: 'Swiss Alps, Switzerland', slug: 'swiss-alps-switzerland', country: 'Switzerland', region: 'Swiss Alps', city: 'Interlaken & Zermatt',
    shortDescription: 'Glacial valleys, panoramic alpine railways, turquoise lakes, and iconic peaks including the Matterhorn.',
    content: '<h2>Discover the Swiss Alps</h2><p>Connected by precision alpine rail, the Swiss Alps link car-free mountain villages, crystalline lakes, and high-altitude glaciers with effortless comfort.</p>',
    bestSeason: 'June – September, December – March',
    climateNotes: 'Mild valley summers and crisp alpine conditions at elevation.',
    travelTips: 'Pack waterproof layers even in summer and travel light for smooth train transfers.',
    highlights: [
      { title: 'Jungfraujoch — Top of Europe', description: 'Cogwheel rail journey to glacier viewpoints.', order: 1 },
      { title: 'Zermatt & Matterhorn', description: 'Car-free village beneath Switzerland’s iconic peak.', order: 2 },
      { title: 'Lakes Thun & Brienz', description: 'Turquoise glacial lakes framed by alpine ridges.', order: 3 },
      { title: 'Scenic Alpine Rail', description: 'Panoramic train journeys across high mountain passes.', order: 4 },
    ],
    featuredImage: '', gallery: [], status: 'published', featured: true, order: 4,
    seo: { title: 'Swiss Alps Travel Guide | Scenic Rail & Mountains', metaDescription: 'Explore the Swiss Alps: Interlaken, Jungfraujoch, Zermatt, Matterhorn, and mountain packages.', robots: 'index, follow' },
  },
  {
    title: 'Serengeti, Tanzania', slug: 'serengeti-tanzania', country: 'Tanzania', region: 'Mara Region', city: 'Serengeti National Park',
    shortDescription: 'Vast golden savannas renowned for the Great Migration, iconic wildlife, and classic East African safaris.',
    content: '<h2>Discover the Serengeti</h2><p>Serengeti National Park protects one of Earth’s most remarkable wildlife ecosystems—home to lions, elephants, giraffes, cheetahs, and massive seasonal herds.</p>',
    bestSeason: 'June – October, January – February',
    climateNotes: 'Warm dry days and cool dawn/evening game drives.',
    travelTips: 'Dress in neutral colors, bring binoculars, and follow guide safety briefings at all times.',
    highlights: [
      { title: 'Great Migration Herds', description: 'Seasonal movement of vast wildebeest and zebra herds.', order: 1 },
      { title: 'Big Five Viewing', description: 'Guided sightings across open savanna and kopjes.', order: 2 },
      { title: 'Central Seronera Valley', description: 'Year-round wildlife density near river corridors.', order: 3 },
      { title: 'Sunrise Savanna Drives', description: 'Golden-hour photography across endless plains.', order: 4 },
    ],
    featuredImage: '', gallery: [], status: 'published', featured: true, order: 5,
    seo: { title: 'Serengeti, Tanzania Safari Guide | Wildlife Parks', metaDescription: 'Discover Serengeti National Park: Great Migration, game drives, seasons, and safari packages.', robots: 'index, follow' },
  },
];

export const DEMO_BLOGS = [
  {
    title: "Discovering Pokhara: Nepal's Gateway to Himalayan Adventure",
    slug: 'discovering-pokhara-himalayan-adventure',
    excerpt: 'From Phewa Lake sunrises to gentle Annapurna ridge walks, explore how to plan an unforgettable trip to Pokhara.',
    category: 'Destination Guide',
    tags: ['nepal', 'pokhara', 'himalayas', 'adventure', 'demo'],
    readingTimeMinutes: 5,
    body: '<h2>Why Travelers Love Pokhara</h2><p>Pokhara pairs effortless lakeside relaxation with direct access to the Annapurna foothills. Mornings begin with golden reflections across Phewa Lake while afternoons invite kayaking, cave visits, or panoramic hikes.</p><h2>Top Experiences</h2><ul><li>Catching sunrise at Sarangkot overlooking Annapurna South and Machapuchare.</li><li>Crossing Phewa Lake by wooden boat to visit Tal Barahi Temple.</li><li>Hiking through terraced villages to Dhampus or the World Peace Pagoda.</li></ul><h2>When to Go</h2><p>October through December and March through May offer the clearest Himalayan visibility and pleasant daytime temperatures. Pair this guide with our <a href="/destinations/pokhara-nepal">Pokhara destination page</a> and <a href="/packages/himalayan-escape-pokhara-adventure">5-day Pokhara Adventure package</a>.</p>',
    status: 'published', featured: true,
    seo: { title: "Discovering Pokhara: Nepal's Himalayan Adventure Guide", metaDescription: 'Plan your Pokhara trip with top attractions, best seasons, and trekking highlights.', robots: 'index, follow' },
  },
  {
    title: "A Complete Guide to Exploring Kyoto's Cultural Heritage",
    slug: 'complete-guide-kyoto-cultural-heritage',
    excerpt: 'Discover Kyoto’s historic temples, serene bamboo groves, tea ceremony etiquette, and seasonal travel tips.',
    category: 'Destination Guide',
    tags: ['japan', 'kyoto', 'culture', 'temples', 'demo'],
    readingTimeMinutes: 6,
    body: '<h2>Timeless Traditions</h2><p>Kyoto preserves the heart of traditional Japan across more than a thousand temples, Shinto shrines, wooden machiya lanes, and manicured Zen gardens.</p><h2>Highlights Not to Miss</h2><ul><li>Early morning walk through Fushimi Inari’s vermilion torii gates.</li><li>Arashiyama Bamboo Grove and Tenryu-ji gardens.</li><li>Matcha tea ceremony and evening lane strolls in Gion.</li></ul><h2>Seasonal Advice</h2><p>Spring cherry blossoms (March–May) and autumn foliage (October–November) are peak seasons—book accommodations early and start temple visits before 8:00 AM. Explore our <a href="/destinations/kyoto-japan">Kyoto guide</a> and <a href="/packages/japan-cultural-discovery">Japan Cultural Discovery tour</a>.</p>',
    status: 'published', featured: true,
    seo: { title: "Kyoto Cultural Heritage Guide | Temples & Tips", metaDescription: 'Navigate Kyoto temples, Arashiyama, Gion, and seasonal timing with practical planning advice.', robots: 'index, follow' },
  },
  {
    title: 'Bali Travel Guide: Beaches, Rice Terraces and Island Experiences',
    slug: 'bali-travel-guide-beaches-rice-terraces',
    excerpt: 'Balance Ubud’s emerald highlands, cliffside sunsets, and coastal wellness on your next Bali holiday.',
    category: 'Destination Guide',
    tags: ['bali', 'indonesia', 'beaches', 'wellness', 'demo'],
    readingTimeMinutes: 5,
    body: '<h2>Two Sides of Bali</h2><p>Splitting your stay between inland Ubud and South Bali’s coastline lets you experience sculpted rice terraces, temple rituals, and relaxed ocean sunsets in one cohesive itinerary.</p><h2>Planning Essentials</h2><ul><li>Dry season runs roughly April through October for sunny beach days.</li><li>Bring modest attire (or borrow a sarong) for temple visits.</li><li>Allow realistic transfer time between regions.</li></ul><p>View our <a href="/destinations/bali-indonesia">Bali destination guide</a> and <a href="/packages/bali-tropical-paradise">Bali Tropical Paradise package</a>.</p>',
    status: 'published', featured: false,
    seo: { title: 'Bali Travel Guide | Beaches, Rice Terraces & Culture', metaDescription: 'Plan a balanced Bali holiday across Ubud rice terraces, Uluwatu cliffs, and tropical beaches.', robots: 'index, follow' },
  },
  {
    title: "Exploring the Swiss Alps: A Journey Through Europe's Mountain Paradise",
    slug: 'exploring-swiss-alps-mountain-paradise',
    excerpt: 'Ride panoramic alpine trains, cruise glacial lakes, and plan unforgettable mountain excursions across Switzerland.',
    category: 'Destination Guide',
    tags: ['switzerland', 'swiss-alps', 'rail', 'mountains', 'demo'],
    readingTimeMinutes: 6,
    body: '<h2>Effortless Alpine Travel</h2><p>Switzerland’s integrated rail network connects turquoise lakes, historic old towns, and high-altitude glaciers without the stress of mountain driving.</p><h2>Essential Regions</h2><ul><li>Lucerne for chapel bridges, lake steamers, and Mt. Pilatus.</li><li>Interlaken and Jungfraujoch for glacial panoramas.</li><li>Car-free Zermatt beneath the iconic Matterhorn.</li></ul><p>See our <a href="/destinations/swiss-alps-switzerland">Swiss Alps destination page</a> and <a href="/packages/swiss-alps-grand-journey">Swiss Alps Grand Journey</a>.</p>',
    status: 'published', featured: false,
    seo: { title: 'Swiss Alps Travel Guide | Scenic Rail & Villages', metaDescription: 'Discover Lucerne, Interlaken, Jungfraujoch, and Zermatt by scenic Swiss rail.', robots: 'index, follow' },
  },
];

export const DEMO_TRAVEL_GUIDES = [
  { title: 'Essential International Travel Preparation Checklist', slug: 'international-travel-preparation-checklist', excerpt: 'Step-by-step passport, visa, insurance, health, and booking checklist before flying abroad.', body: '<h2>Before You Depart</h2><ul><li>Confirm passport validity (typically 6+ months beyond return date).</li><li>Check visa entry rules and retain printed/digital confirmations.</li><li>Review travel medical insurance coverage and emergency contacts.</li><li>Notify your bank and pack international power adapters.</li></ul>' },
  { title: 'How to Choose the Right Travel Package', slug: 'how-to-choose-right-travel-package', excerpt: 'Compare pace, inclusions, group size, difficulty, and travel season to pick the best itinerary.', body: '<h2>Matching Trip Style to Your Goals</h2><p>Look beyond headline prices by checking included meals, transfers, guided excursions, and activity difficulty. Smaller groups typically offer more flexibility, while guided cultural trips simplify local logistics.</p>' },
  { title: 'Smart Packing Tips for Every Type of Journey', slug: 'smart-packing-tips-every-journey', excerpt: 'Pack lighter and smarter for mountain treks, tropical escapes, cities, and safaris.', body: '<h2>Layering & Essentials</h2><ul><li>Use lightweight breathable layers suited to local climate swings.</li><li>Keep medications, chargers, and one change of clothes in carry-on luggage.</li><li>Choose broken-in footwear appropriate to your planned terrain.</li></ul>' },
  { title: 'Travel Safety and Responsible Tourism Guidelines', slug: 'travel-safety-responsible-tourism', excerpt: 'Simple habits that respect local communities, wildlife, and natural landscapes while keeping you safe.', body: '<h2>Traveling Thoughtfully</h2><ul><li>Respect dress codes and photography etiquette at sacred sites.</li><li>Keep safe viewing distances from wildlife on safari or trails.</li><li>Carry a reusable bottle and avoid leaving waste in natural areas.</li></ul>' },
  { title: 'Understanding Travel Seasons, Weather and Local Customs', slug: 'travel-seasons-weather-local-customs', excerpt: 'Choose ideal travel windows and prepare for regional festivals, weather patterns, and etiquette.', body: '<h2>Timing Your Trip</h2><p>Shoulder seasons often balance pleasant weather, lower crowds, and smoother logistics. Research regional rainfall, public holidays, and local greeting customs before finalizing travel dates.</p>' },
].map((g) => ({
  ...g,
  category: 'Travel Guidance',
  tags: ['travel-guide', 'planning', 'demo'],
  readingTimeMinutes: 4,
  status: 'published',
  featured: false,
  seo: { title: `${g.title} | Travel Guidance`, metaDescription: g.excerpt, robots: 'index, follow' },
}));

export const DEMO_ABOUT_PAGE = {
  title: 'About Travel Solution',
  slug: 'about-us',
  excerpt: 'Discover the World. Experience More. Thoughtfully designed journeys, meaningful experiences and unforgettable destinations.',
  status: 'published',
  layout: 'landing',
  placement: { showInHeader: false, showInFooter: true, isHomepage: false },
  blocks: [
    {
      type: 'hero',
      title: 'Discover the World. Experience More.',
      content: 'Thoughtfully designed journeys, meaningful experiences and unforgettable destinations. (Demonstration profile content — replace with verified client company details before launch.)',
      buttonText: 'Explore Destinations',
      buttonLink: '/destinations',
      order: 0,
    },
    {
      type: 'rich_text',
      title: 'Our Story, Mission & Travel Philosophy',
      content: '<p><strong>Note:</strong> The profile below is demonstration copy provided for CMS preview. Update with your real agency history, licenses, and team story inside Admin → Pages.</p><h3>Our Mission</h3><p>To make international travel planning clear, reliable, and rewarding by pairing well-paced itineraries with attentive local guidance.</p><h3>Our Vision</h3><p>A world where travelers connect respectfully with landscapes, cultures, and communities across every destination.</p><h3>Responsible Tourism</h3><p>We prioritize respectful cultural exchange, wildlife-safe viewing practices, and supporting local hospitality providers.</p>',
      order: 1,
    },
    {
      type: 'features',
      title: 'Core Values & Why Choose Us',
      items: [
        { title: 'Transparent Itineraries', description: 'Clear day-by-day plans with honest inclusions and exclusions.' },
        { title: 'Thoughtful Pacing', description: 'Balanced travel days leaving room for discovery and rest.' },
        { title: 'Personal Enquiry Support', description: 'Flexible customization through direct enquiry rather than rigid checkout.' },
        { title: 'Responsible Travel', description: 'Respectful visits to heritage sites, communities, and wildlife habitats.' },
      ],
      order: 2,
    },
    {
      type: 'cta',
      title: 'Ready to Plan Your Next Journey?',
      content: 'Tell us where you would like to go and our team will reply with tailored options.',
      buttonText: 'Plan a Trip',
      buttonLink: '/contact',
      order: 3,
    },
  ],
  seo: {
    title: 'About Us | Travel Solution (Demo Profile)',
    metaDescription: 'Learn about our travel philosophy, mission, values, and approach to responsible international journeys.',
    robots: 'index, follow',
  },
};

export const DEMO_CMS_PAGES = [
  {
    title: 'Home',
    slug: 'home',
    excerpt: 'Discover curated destinations, multi-day tour packages, and travel guides.',
    status: 'published',
    layout: 'landing',
    order: 0,
    placement: { showInHeader: true, showInFooter: true, isHomepage: true },
    blocks: [
      {
        type: 'hero',
        title: 'Discover the World. Experience More.',
        content: 'Explore curated destinations, thoughtfully paced tour packages, and practical travel guides.',
        buttonText: 'Explore Destinations',
        buttonLink: '/destinations',
        order: 0,
      },
    ],
    seo: { title: 'Home | Travel Solution', metaDescription: 'Explore curated travel destinations and tour packages.', robots: 'index, follow' },
  },
  {
    title: 'About Us',
    slug: 'about-us',
    excerpt: DEMO_ABOUT_PAGE.excerpt,
    status: 'published',
    layout: 'landing',
    order: 1,
    placement: { showInHeader: true, showInFooter: true, isHomepage: false },
    blocks: DEMO_ABOUT_PAGE.blocks,
    seo: DEMO_ABOUT_PAGE.seo,
  },
  {
    title: 'Tour Packages',
    slug: 'tour-packages',
    excerpt: 'Browse curated multi-day international tour packages with structured itineraries, inclusions, and flexible enquiry support.',
    status: 'published',
    layout: 'landing',
    order: 2,
    placement: { showInHeader: true, showInFooter: true, isHomepage: false },
    blocks: [
      {
        type: 'hero',
        title: 'Curated Tour Packages',
        content: 'Choose from adventure, cultural, leisure, alpine rail, and wildlife safari itineraries tailored to your travel pace.',
        buttonText: 'Enquire Now',
        buttonLink: '/contact',
        order: 0,
      },
      {
        type: 'rich_text',
        title: 'How Our Tour Packages Work',
        content: '<p>Every itinerary lists transparent duration, difficulty, group size, daily activities, inclusions, and exclusions. Submit an enquiry with your preferred dates and our team will reply with tailored availability and pricing options.</p>',
        order: 1,
      },
      {
        type: 'cta',
        title: 'Looking for a Custom Itinerary?',
        content: 'Share your destination, travel dates, and group size for a personalized trip plan.',
        buttonText: 'Plan a Trip',
        buttonLink: '/contact',
        order: 2,
      },
    ],
    seo: { title: 'Tour Packages | Travel Solution', metaDescription: 'Browse international tour packages with complete day-by-day itineraries.', robots: 'index, follow' },
  },
  {
    title: 'Destinations',
    slug: 'destinations',
    excerpt: 'Explore our featured destinations across Nepal, Japan, Indonesia, Switzerland, and Tanzania.',
    status: 'published',
    layout: 'landing',
    order: 3,
    placement: { showInHeader: true, showInFooter: true, isHomepage: false },
    blocks: [
      {
        type: 'hero',
        title: 'Explore Global Destinations',
        content: 'From Himalayan lakes and ancient temples to alpine peaks and savanna wildlife parks.',
        buttonText: 'View Tour Packages',
        buttonLink: '/tour-packages',
        order: 0,
      },
      {
        type: 'rich_text',
        title: 'Featured Regions',
        content: '<ul><li><strong>Pokhara, Nepal</strong> — Lakes, mountain viewpoints, and soft adventure.</li><li><strong>Kyoto, Japan</strong> — Temples, bamboo groves, and living cultural heritage.</li><li><strong>Bali, Indonesia</strong> — Rice terraces, wellness retreats, and coastal sunsets.</li><li><strong>Swiss Alps, Switzerland</strong> — Scenic rail journeys and alpine villages.</li><li><strong>Serengeti, Tanzania</strong> — Guided wildlife safaris and vast golden plains.</li></ul>',
        order: 1,
      },
    ],
    seo: { title: 'Destinations | Travel Solution', metaDescription: 'Discover global travel destinations, highlights, best seasons, and travel tips.', robots: 'index, follow' },
  },
  {
    title: 'Blogs',
    slug: 'blogs',
    excerpt: 'Read destination guides, seasonal advice, packing checklists, and travel stories.',
    status: 'published',
    layout: 'default',
    order: 4,
    placement: { showInHeader: true, showInFooter: true, isHomepage: false },
    blocks: [
      {
        type: 'hero',
        title: 'Travel Blog & Guides',
        content: 'Practical guides, seasonal planning tips, and destination insights for smarter international journeys.',
        buttonText: 'Browse Articles',
        buttonLink: '/blog',
        order: 0,
      },
      {
        type: 'rich_text',
        title: 'What You Will Find Here',
        content: '<p>Explore in-depth destination guides for Pokhara, Kyoto, Bali, and the Swiss Alps alongside packing tips, safety guidance, and responsible tourism checklists.</p>',
        order: 1,
      },
    ],
    seo: { title: 'Blogs & Travel Guides | Travel Solution', metaDescription: 'Destination articles, seasonal planning guides, and practical travel advice.', robots: 'index, follow' },
  },
  {
    title: 'Events',
    slug: 'events',
    excerpt: 'Upcoming seasonal departures, cultural festival journeys, and curated group travel events.',
    status: 'published',
    layout: 'landing',
    order: 5,
    placement: { showInHeader: true, showInFooter: true, isHomepage: false },
    blocks: [
      {
        type: 'hero',
        title: 'Seasonal Events & Departures',
        content: 'Discover seasonal travel highlights, cultural festivals, and small-group departure windows. (Demo event overview — update with confirmed dates inside Admin → Pages.)',
        buttonText: 'Ask About Upcoming Dates',
        buttonLink: '/contact',
        order: 0,
      },
      {
        type: 'rich_text',
        title: 'Featured Seasonal Highlights (Illustrative)',
        content: '<ul><li><strong>Spring Cherry Blossom Season — Kyoto</strong> (March – May)</li><li><strong>Autumn Himalayan Trekking Window — Pokhara</strong> (October – December)</li><li><strong>Dry Season Island Escapes — Bali</strong> (April – October)</li><li><strong>Summer Alpine Rail Season — Swiss Alps</strong> (June – September)</li><li><strong>Dry Season Safari Viewing — Serengeti</strong> (June – October)</li></ul>',
        order: 1,
      },
      {
        type: 'cta',
        title: 'Interested in a Group Departure?',
        content: 'Contact our team with your preferred season and group size.',
        buttonText: 'Enquire About Events',
        buttonLink: '/contact',
        order: 2,
      },
    ],
    seo: { title: 'Events & Seasonal Departures | Travel Solution', metaDescription: 'Explore seasonal travel events and curated group departure windows.', robots: 'index, follow' },
  },
  {
    title: 'Contact Us',
    slug: 'contact',
    excerpt: 'Get in touch with our travel team to plan a trip or enquire about any tour package.',
    status: 'published',
    layout: 'default',
    order: 6,
    placement: { showInHeader: true, showInFooter: true, isHomepage: false },
    blocks: [
      {
        type: 'hero',
        title: 'Contact Us',
        content: 'Have a destination or tour package in mind? Send an enquiry with your preferred travel dates and group size.',
        buttonText: 'Explore Tour Packages',
        buttonLink: '/tour-packages',
        order: 0,
      },
    ],
    seo: { title: 'Contact Us | Travel Solution', metaDescription: 'Send a travel enquiry or request a customized itinerary.', robots: 'index, follow' },
  },
];

export const DEMO_POPUP = {
  title: 'Your Next Adventure Is Calling',
  content: 'Explore extraordinary destinations and discover thoughtfully designed journeys for your next holiday.',
  mediaUrl: '',
  ctaText: 'Explore Tour Packages',
  ctaLink: '/packages',
  status: 'active',
  frequency: 'once_per_day',
  startDate: null,
  endDate: null,
};

export const DEMO_TESTIMONIALS = [
  { clientName: 'Maya R. (Demo)', clientRole: 'Pokhara Adventure Traveler', company: 'Demo Testimonial', rating: 5, quote: 'The Sarangkot sunrise and Dhampus ridge hike were paced perfectly with calm evenings by Phewa Lake.', order: 1, status: 'published', featured: true },
  { clientName: 'Liam T. (Demo)', clientRole: 'Kyoto Cultural Traveler', company: 'Demo Testimonial', rating: 5, quote: 'Early temple visits, the matcha tea ceremony, and the Nara day trip made Kyoto deeply memorable.', order: 2, status: 'published', featured: true },
  { clientName: 'Sophia K. (Demo)', clientRole: 'Bali Leisure Traveler', company: 'Demo Testimonial', rating: 5, quote: 'Splitting our stay between Ubud rice terraces and Uluwatu sunsets felt effortless and restorative.', order: 3, status: 'published', featured: true },
  { clientName: 'Noah B. (Demo)', clientRole: 'Swiss Alps Rail Traveler', company: 'Demo Testimonial', rating: 5, quote: 'Seamless Swiss train connections from Lucerne to Zermatt with unforgettable alpine views every day.', order: 4, status: 'published', featured: false },
  { clientName: 'Amara N. (Demo)', clientRole: 'Serengeti Safari Traveler', company: 'Demo Testimonial', rating: 5, quote: 'Our naturalist guide knew the savanna intimately—sunrise drives across Seronera were extraordinary.', order: 5, status: 'published', featured: false },
  { clientName: 'David L. (Demo)', clientRole: 'Custom Trip Planner', company: 'Demo Testimonial', rating: 5, quote: 'Quick, honest enquiry communication helped us tailor a multi-stop family holiday without guesswork.', order: 6, status: 'published', featured: false },
];

export const DEMO_TEAM = [
  { name: 'Alex Morgan', designation: 'Founder & Travel Director', bio: 'Fictional demo profile: Oversees curated itinerary design and destination partnerships across Asia, Europe, and Africa.', order: 1, status: 'active' },
  { name: 'Sarah Wilson', designation: 'Travel Experience Manager', bio: 'Fictional demo profile: Shapes cultural experiences, pacing, and traveler preparation guides.', order: 2, status: 'active' },
  { name: 'Daniel Carter', designation: 'International Tour Coordinator', bio: 'Fictional demo profile: Coordinates rail, safari, and regional ground logistics for small-group departures.', order: 3, status: 'active' },
  { name: 'Emily Johnson', designation: 'Customer Experience Specialist', bio: 'Fictional demo profile: Supports enquiries, custom itinerary adjustments, and pre-departure questions.', order: 4, status: 'active' },
];

export const DEMO_FAQS = [
  { question: 'How do I book a tour package?', answer: 'Submit an enquiry from any tour package page or the Plan a Trip page with your preferred dates and group size. (Demo policy: bookings are finalized after direct confirmation.)', category: 'Booking', order: 1, status: 'published' },
  { question: 'What is included in a tour package?', answer: 'Each package page lists exact inclusions such as accommodations, guided tours, listed meals, permits, and local transfers.', category: 'Packages', order: 2, status: 'published' },
  { question: 'Can I customize my travel itinerary?', answer: 'Yes. Mention preferred extra days, hotel upgrades, or private departures in your enquiry message.', category: 'Customization', order: 3, status: 'published' },
  { question: 'What payment methods are accepted?', answer: 'Illustrative demo policy: Accepted payment methods and deposit terms are confirmed directly with your travel advisor during booking.', category: 'Payments', order: 4, status: 'published' },
  { question: 'Can I cancel or reschedule my booking?', answer: 'Illustrative demo policy: Cancellation and rescheduling rules vary by supplier and season; exact terms are shared in writing before confirmation.', category: 'Policies', order: 5, status: 'published' },
  { question: 'What documents do I need for international travel?', answer: 'Typically a passport valid for 6+ months beyond return, required visas, travel insurance, and itinerary confirmations.', category: 'Preparation', order: 6, status: 'published' },
  { question: 'Are flights included in package prices?', answer: 'International airfare is generally excluded unless explicitly stated under the package inclusions section.', category: 'Pricing', order: 7, status: 'published' },
  { question: 'Are the tours suitable for families?', answer: 'Easy and leisure-rated tours suit most families. Please check activity difficulty and share traveler ages when enquiring.', category: 'General', order: 8, status: 'published' },
  { question: 'What happens if a tour is affected by bad weather?', answer: 'Local guides prioritize safety and may adjust excursion order or offer suitable alternatives when weather affects visibility or trails.', category: 'Safety', order: 9, status: 'published' },
  { question: 'How can I contact the travel support team?', answer: 'Use the Plan a Trip contact form or the configured business email/WhatsApp contact displayed on the Contact page.', category: 'Support', order: 10, status: 'published' },
];

export const DEMO_SLIDERS_SPEC = [
  { key: 'global', title: 'Explore the World, One Journey at a Time.', subtitle: 'Curated destinations and thoughtfully paced tours.', ctaText: 'Explore Destinations', ctaLink: '/destinations', order: 1 },
  { key: 'pokhara', title: 'Find Your Next Himalayan Escape.', subtitle: 'Phewa Lake, Sarangkot sunrises, and Annapurna views.', ctaText: 'Discover Pokhara', ctaLink: '/destinations/pokhara-nepal', order: 2 },
  { key: 'bali', title: 'Experience the Beauty of Bali.', subtitle: 'Emerald rice terraces, wellness, and golden coasts.', ctaText: 'Explore Bali', ctaLink: '/destinations/bali-indonesia', order: 3 },
  { key: 'kyoto', title: 'Discover Culture Beyond Expectations.', subtitle: 'Temples, bamboo groves, and timeless traditions.', ctaText: 'Explore Kyoto', ctaLink: '/destinations/kyoto-japan', order: 4 },
  { key: 'alps', title: 'Your Next Adventure Starts Here.', subtitle: 'Scenic rail and iconic peaks in the Swiss Alps.', ctaText: 'View Tour Packages', ctaLink: '/packages', order: 5 },
];

export const DEMO_PARTNERS_SPEC = [
  { key: 'accommodation', name: 'Global Accommodation Network (Demo)', websiteUrl: 'https://example.com', altText: 'Global Accommodation Network demo partner', order: 1 },
  { key: 'adventure', name: 'Adventure Travel Collective (Demo)', websiteUrl: 'https://example.com', altText: 'Adventure Travel Collective demo partner', order: 2 },
  { key: 'airlines', name: 'International Airline Partners (Demo)', websiteUrl: 'https://example.com', altText: 'International Airline Partners demo partner', order: 3 },
  { key: 'local', name: 'Local Destination Experts (Demo)', websiteUrl: 'https://example.com', altText: 'Local Destination Experts demo partner', order: 4 },
  { key: 'responsible', name: 'Responsible Tourism Alliance (Demo)', websiteUrl: 'https://example.com', altText: 'Responsible Tourism Alliance demo partner', order: 5 },
];

export function buildDemoPackages(destMap) {
  return [
    {
      title: 'Himalayan Escape — Pokhara Adventure', slug: 'himalayan-escape-pokhara-adventure', category: 'Adventure', tripStyle: 'Small Group',
      primaryDestination: destMap.get('pokhara-nepal')._id, durationDays: 5, durationNights: 4, startingPrice: 450, currency: 'USD', priceUnit: 'per person',
      groupSize: { min: 2, max: 12 }, difficulty: 'moderate',
      shortDescription: 'Five active days in Pokhara combining Sarangkot sunrise, hillside hiking, and Phewa Lake boating.',
      fullDescription: '<p>Experience Nepal’s lake city with gentle Himalayan trekking, sunrise viewpoints, and lakeside relaxation.</p>',
      highlights: [{ title: 'Sarangkot Sunrise', description: 'Dawn views over Annapurna and Machapuchare.', order: 1 }, { title: 'Dhampus Ridge Trek', description: 'Traditional village hike with snow peaks.', order: 2 }],
      itinerary: [
        { dayNumber: 1, title: 'Arrival in Pokhara & Lakeside Stroll', description: '<p>Check in, trip briefing, and evening Phewa Lake walk.</p>', meals: 'Welcome Dinner', accommodation: 'Lakeside Hotel' },
        { dayNumber: 2, title: 'Sarangkot Sunrise & Valley Sightseeing', description: '<p>Sunrise drive plus Devi’s Fall, Gupteshwor Cave, and Mountain Museum.</p>', meals: 'Breakfast', accommodation: 'Lakeside Hotel' },
        { dayNumber: 3, title: 'Guided Dhampus Ridge Trek', description: '<p>Hike through terraced fields to Dhampus village.</p>', meals: 'Breakfast, Lunch', accommodation: 'Mountain Lodge' },
        { dayNumber: 4, title: 'Phewa Boating & Peace Pagoda', description: '<p>Boat crossing and climb to World Peace Pagoda for sunset.</p>', meals: 'Breakfast', accommodation: 'Lakeside Hotel' },
        { dayNumber: 5, title: 'Leisure Morning & Departure', description: '<p>Optional paragliding or lakeside coffee before transfer.</p>', meals: 'Breakfast', accommodation: '' },
      ],
      inclusions: ['4 nights accommodation', 'Daily breakfast & 1 welcome dinner', 'Local English-speaking guide', 'Ground transfers per itinerary'],
      exclusions: ['Flights', 'Travel insurance', 'Optional paragliding & personal expenses'],
      faqs: [{ question: 'How difficult is the Dhampus hike?', answer: 'Moderate 3–4 hour walk on village steps and trails.', order: 1 }],
      departureInfo: 'Best Oct–Dec & Mar–May.', status: 'published', isFeatured: true, order: 1, publishedAt: new Date(),
      seo: { title: 'Himalayan Escape — Pokhara Adventure (5 Days)', metaDescription: '5-day Pokhara adventure package from USD 450 per person.', robots: 'index, follow' },
    },
    {
      title: 'Japan Cultural Discovery', slug: 'japan-cultural-discovery', category: 'Cultural', tripStyle: 'Guided Cultural',
      primaryDestination: destMap.get('kyoto-japan')._id, durationDays: 6, durationNights: 5, startingPrice: 1250, currency: 'USD', priceUnit: 'per person',
      groupSize: { min: 2, max: 10 }, difficulty: 'easy',
      shortDescription: 'Six immersive days exploring Kyoto’s temples, tea ceremony traditions, bamboo groves, and Nara.',
      fullDescription: '<p>Step into centuries of Japanese heritage, Zen gardens, and culinary traditions across Kyoto and Nara.</p>',
      highlights: [{ title: 'Tea Ceremony', description: 'Guided matcha ceremony in a historic townhouse.', order: 1 }, { title: 'Nara Day Trip', description: 'Todai-ji Temple and Nara Park.', order: 2 }],
      itinerary: [
        { dayNumber: 1, title: 'Arrival in Kyoto', description: '<p>Transfer to central Kyoto and evening Nishiki orientation.</p>', meals: '', accommodation: 'Kyoto Hotel' },
        { dayNumber: 2, title: 'Eastern Kyoto & Tea Ceremony', description: '<p>Kiyomizu-dera, Ninenzaka, and matcha tea ceremony.</p>', meals: 'Breakfast', accommodation: 'Kyoto Hotel' },
        { dayNumber: 3, title: 'Arashiyama & Golden Pavilion', description: '<p>Bamboo grove, Tenryu-ji, and Kinkaku-ji.</p>', meals: 'Breakfast', accommodation: 'Kyoto Hotel' },
        { dayNumber: 4, title: 'Fushimi Inari & Nara', description: '<p>Torii gates followed by Todai-ji Temple excursion.</p>', meals: 'Breakfast', accommodation: 'Kyoto Hotel' },
        { dayNumber: 5, title: 'Craft Workshop & Gion Walk', description: '<p>Morning craft session and evening Gion heritage walk.</p>', meals: 'Breakfast, Farewell Dinner', accommodation: 'Kyoto Hotel' },
        { dayNumber: 6, title: 'Departure from Kyoto', description: '<p>Breakfast and onward station or airport transfer.</p>', meals: 'Breakfast', accommodation: '' },
      ],
      inclusions: ['5 nights central Kyoto hotel', 'Daily breakfast & farewell dinner', 'Licensed cultural guide', 'Tea ceremony & workshop'],
      exclusions: ['International flights', 'Visa fees & travel insurance', 'Unlisted meals'],
      faqs: [{ question: 'Suitable for first-time visitors?', answer: 'Yes, covers signature Kyoto sites at an easy pace.', order: 1 }],
      departureInfo: 'Monthly departures.', status: 'published', isFeatured: true, order: 2, publishedAt: new Date(),
      seo: { title: 'Japan Cultural Discovery — 6 Days in Kyoto', metaDescription: '6-day Kyoto cultural tour from USD 1,250 per person.', robots: 'index, follow' },
    },
    {
      title: 'Bali Tropical Paradise', slug: 'bali-tropical-paradise', category: 'Leisure', tripStyle: 'Relaxed Escape',
      primaryDestination: destMap.get('bali-indonesia')._id, durationDays: 5, durationNights: 4, startingPrice: 680, currency: 'USD', priceUnit: 'per person',
      groupSize: { min: 2, max: 12 }, difficulty: 'easy',
      shortDescription: 'Five relaxed days combining Ubud rice terraces, wellness mornings, cliffside temples, and coastal sunsets.',
      fullDescription: '<p>Balance tranquil highland greenery with golden Indian Ocean shores across Ubud and South Bali.</p>',
      highlights: [{ title: 'Ubud Rice Terraces', description: 'Guided Tegallalang & Tirta Empul visit.', order: 1 }, { title: 'Uluwatu Sunset', description: 'Clifftop sea temple views.', order: 2 }],
      itinerary: [
        { dayNumber: 1, title: 'Arrival & Transfer to Ubud', description: '<p>Airport welcome and drive to Ubud garden resort.</p>', meals: '', accommodation: 'Ubud Resort' },
        { dayNumber: 2, title: 'Tegallalang & Sacred Springs', description: '<p>Rice terraces, Tirta Empul, and artisan market.</p>', meals: 'Breakfast, Lunch', accommodation: 'Ubud Resort' },
        { dayNumber: 3, title: 'Wellness Morning & Coastal Transfer', description: '<p>Spa session and transfer to South Bali beach.</p>', meals: 'Breakfast', accommodation: 'Beach Resort' },
        { dayNumber: 4, title: 'Beach Leisure & Uluwatu Sunset', description: '<p>Free ocean morning and Uluwatu sunset dinner.</p>', meals: 'Breakfast, Dinner', accommodation: 'Beach Resort' },
        { dayNumber: 5, title: 'Departure from Bali', description: '<p>Breakfast and private airport transfer.</p>', meals: 'Breakfast', accommodation: '' },
      ],
      inclusions: ['4 nights resort stay', 'Daily breakfast & listed meals', 'Private driver-guide', 'Temple entries & 60-min spa'],
      exclusions: ['Flights & visa on arrival', 'Travel insurance', 'Optional water sports'],
      faqs: [{ question: 'Best dry-season months?', answer: 'April through October typically brings sunny skies.', order: 1 }],
      departureInfo: 'Flexible private departures.', status: 'published', isFeatured: true, order: 3, publishedAt: new Date(),
      seo: { title: 'Bali Tropical Paradise — 5 Days', metaDescription: '5-day Bali leisure holiday from USD 680 per person.', robots: 'index, follow' },
    },
    {
      title: 'Swiss Alps Grand Journey', slug: 'swiss-alps-grand-journey', category: 'Nature & Adventure', tripStyle: 'Scenic Rail & Alpine',
      primaryDestination: destMap.get('swiss-alps-switzerland')._id, durationDays: 7, durationNights: 6, startingPrice: 2400, currency: 'USD', priceUnit: 'per person',
      groupSize: { min: 2, max: 10 }, difficulty: 'moderate',
      shortDescription: 'Seven scenic days linking Lucerne, Interlaken, Jungfraujoch, and Zermatt beneath the Matterhorn.',
      fullDescription: '<p>Travel by panoramic rail, lake steamer, and mountain cogwheel railway through Switzerland’s alpine heart.</p>',
      highlights: [{ title: 'Jungfraujoch', description: 'Cogwheel ascent to glacier viewpoints.', order: 1 }, { title: 'Gornergrat & Matterhorn', description: 'Panoramic ridge views above Zermatt.', order: 2 }],
      itinerary: [
        { dayNumber: 1, title: 'Zurich to Lucerne', description: '<p>Arrival rail transfer and Chapel Bridge walk.</p>', meals: '', accommodation: 'Lucerne Hotel' },
        { dayNumber: 2, title: 'Lake Lucerne Cruise', description: '<p>Glacial lake steamer and mountain cableway.</p>', meals: 'Breakfast', accommodation: 'Lucerne Hotel' },
        { dayNumber: 3, title: 'Scenic Rail to Interlaken', description: '<p>Brünig Pass journey into Bernese Oberland.</p>', meals: 'Breakfast', accommodation: 'Interlaken Hotel' },
        { dayNumber: 4, title: 'Jungfraujoch — Top of Europe', description: '<p>Cogwheel rail excursion to Aletsch Glacier.</p>', meals: 'Breakfast', accommodation: 'Interlaken Hotel' },
        { dayNumber: 5, title: 'Train to Zermatt', description: '<p>Scenic ride up to car-free Zermatt village.</p>', meals: 'Breakfast', accommodation: 'Zermatt Chalet' },
        { dayNumber: 6, title: 'Gornergrat Ridge & Trail', description: '<p>Matterhorn panorama and optional ridge walk.</p>', meals: 'Breakfast, Dinner', accommodation: 'Zermatt Chalet' },
        { dayNumber: 7, title: 'Departure Transfer', description: '<p>Swiss rail transfer to Zurich or Geneva.</p>', meals: 'Breakfast', accommodation: '' },
      ],
      inclusions: ['6 nights alpine hotels', 'Daily breakfast & farewell dinner', 'Second-class Swiss rail transfers', 'Jungfraujoch & Gornergrat tickets'],
      exclusions: ['International flights', 'Schengen visa & insurance', 'Unlisted meals'],
      faqs: [{ question: 'Are transfers easy with luggage?', answer: 'Yes, stations are well equipped with ramps and lifts.', order: 1 }],
      departureInfo: 'June–October departures.', status: 'published', isFeatured: true, order: 4, publishedAt: new Date(),
      seo: { title: 'Swiss Alps Grand Journey — 7 Days', metaDescription: '7-day Swiss Alps scenic rail package from USD 2,400 per person.', robots: 'index, follow' },
    },
    {
      title: 'African Wildlife Safari', slug: 'african-wildlife-safari', category: 'Wildlife Safari', tripStyle: 'Guided Safari',
      primaryDestination: destMap.get('serengeti-tanzania')._id, durationDays: 6, durationNights: 5, startingPrice: 1850, currency: 'USD', priceUnit: 'per person',
      groupSize: { min: 2, max: 8 }, difficulty: 'moderate',
      shortDescription: 'Six days on guided 4x4 game drives across the Serengeti plains in search of iconic African wildlife.',
      fullDescription: '<p>Venture into Tanzania’s celebrated Serengeti ecosystem with naturalist guides and sunrise-to-sunset drives.</p>',
      highlights: [{ title: '4x4 Game Drives', description: 'Pop-roof safari vehicle with window seats.', order: 1 }, { title: 'Seronera Plains', description: 'Year-round wildlife viewing.', order: 2 }],
      itinerary: [
        { dayNumber: 1, title: 'Arrival & Briefing', description: '<p>Transfer to gateway lodge and meet your guide.</p>', meals: 'Dinner', accommodation: 'Gateway Lodge' },
        { dayNumber: 2, title: 'Enter Serengeti', description: '<p>Overland drive and afternoon game drive.</p>', meals: 'Breakfast, Lunch, Dinner', accommodation: 'Tented Camp' },
        { dayNumber: 3, title: 'Central Serengeti Full Day', description: '<p>Dawn-to-dusk wildlife viewing along Seronera River.</p>', meals: 'Breakfast, Lunch, Dinner', accommodation: 'Tented Camp' },
        { dayNumber: 4, title: 'Open Plains Exploration', description: '<p>Predator tracking around kopjes and grasslands.</p>', meals: 'Breakfast, Lunch, Dinner', accommodation: 'Safari Lodge' },
        { dayNumber: 5, title: 'Sunrise Drive & Return', description: '<p>Final golden-hour game drive and return lodge dinner.</p>', meals: 'Breakfast, Lunch, Dinner', accommodation: 'Gateway Lodge' },
        { dayNumber: 6, title: 'Departure', description: '<p>Breakfast and transfer to the airport.</p>', meals: 'Breakfast', accommodation: '' },
      ],
      inclusions: ['5 nights lodge & tented camps', 'All safari meals listed', '4x4 vehicle & naturalist guide', 'Park conservation fees'],
      exclusions: ['Flights, visa & vaccinations', 'Insurance & gratuities', 'Optional balloon safari'],
      faqs: [{ question: 'Max travelers per vehicle?', answer: 'Up to 8 travelers with guaranteed window seating.', order: 1 }],
      departureInfo: 'Peak dry season June–October.', status: 'published', isFeatured: true, order: 5, publishedAt: new Date(),
      seo: { title: 'African Wildlife Safari — 6 Days Serengeti', metaDescription: '6-day Serengeti wildlife safari from USD 1,850 per person.', robots: 'index, follow' },
    },
  ];
}

function buildDemoEnquiries(pkgMap) {
  return [
    { name: 'Rohan Sharma (Demo)', email: 'rohan.demo@example.com', phone: '+977-000-000001', subject: 'Pokhara Adventure Tour Enquiry', message: 'Interested in a 5-day Pokhara trip for 4 adults this October.', pkgSlug: 'himalayan-escape-pokhara-adventure', preferredTravelDate: '2027-10-12', travelerCount: 4, status: 'new' },
    { name: 'Hannah Sato (Demo)', email: 'hannah.demo@example.com', phone: '+1-555-010-0002', subject: 'Kyoto Cultural Holiday Enquiry', message: 'Could we add an extra night in Kyoto during spring?', pkgSlug: 'japan-cultural-discovery', preferredTravelDate: '2027-04-05', travelerCount: 2, status: 'in_progress' },
    { name: 'Marcus Lee (Demo)', email: 'marcus.demo@example.com', phone: '+1-555-010-0003', subject: 'Bali Family Holiday Enquiry', message: 'Planning a relaxed family holiday with two children.', pkgSlug: 'bali-tropical-paradise', preferredTravelDate: '2027-07-18', travelerCount: 4, status: 'new' },
    { name: 'Elena Novak (Demo)', email: 'elena.demo@example.com', phone: '+44-000-000004', subject: 'Swiss Alps Package Enquiry', message: 'Would like details on first-class rail upgrades for September.', pkgSlug: 'swiss-alps-grand-journey', preferredTravelDate: '2027-09-10', travelerCount: 2, status: 'replied' },
    { name: 'Samuel Brooks (Demo)', email: 'samuel.demo@example.com', phone: '+1-555-010-0005', subject: 'General Customized International Tour', message: 'Looking to combine cultural stops and nature over 10 days.', pkgSlug: null, preferredTravelDate: '2027-11-01', travelerCount: 2, status: 'new' },
  ].map(({ pkgSlug, ...rest }) => {
    const pkg = pkgSlug ? pkgMap.get(pkgSlug) : null;
    return {
      ...rest,
      sourcePage: pkg ? `/packages/${pkg.slug}` : '/contact',
      packageRef: pkg?._id || null,
      packageSlug: pkg?.slug || '',
      packageTitle: pkg?.title || '',
    };
  });
}

async function run() {
  if (isProd && !isDryRun) {
    throw new Error('Refusing to seed demo travel data when NODE_ENV=production. Pass --dry-run to preview.');
  }

  console.log(`[TravelDemoSeed] Mode: ${isDryRun ? 'DRY RUN (no DB writes)' : 'DEVELOPMENT SEED'}`);
  if (isDryRun) {
    console.log('  - Package Categories:', DEMO_CATEGORIES.length);
    console.log('  - Destinations:', DEMO_DESTINATIONS.length);
    console.log('  - Tour Packages:', 5);
    console.log('  - Travel Blogs:', DEMO_BLOGS.length);
    console.log('  - Travel Guides (BlogPost category):', DEMO_TRAVEL_GUIDES.length);
    console.log('  - About Us Page:', 1);
    console.log('  - Homepage Sliders spec:', DEMO_SLIDERS_SPEC.length, '(skipped until verified mediaUrl supplied)');
    console.log('  - Homepage Popup:', 1);
    console.log('  - Testimonials (demo):', DEMO_TESTIMONIALS.length);
    console.log('  - Team Members (demo):', DEMO_TEAM.length);
    console.log('  - Travel Partners spec:', DEMO_PARTNERS_SPEC.length, '(skipped until verified logo supplied)');
    console.log('  - FAQs:', DEMO_FAQS.length);
    console.log('  - Sample Enquiries:', 5);
    return;
  }

  await connectDB();
  if (mongoose.connection.name !== allowedDbName) {
    throw new Error(`Safety abort: connected DB is "${mongoose.connection.name}", expected "${allowedDbName}".`);
  }

  const destMap = new Map();
  const pkgMap = new Map();

  if (shouldRun('categories')) {
    for (const c of DEMO_CATEGORIES) {
      await PackageCategory.findOneAndUpdate({ slug: c.slug }, { $setOnInsert: { ...c, status: 'active', isDeleted: false } }, { upsert: true });
    }
  }
  if (shouldRun('destinations') || shouldRun('packages') || shouldRun('enquiries')) {
    for (const d of DEMO_DESTINATIONS) {
      const doc = await Destination.findOneAndUpdate({ slug: d.slug }, { $setOnInsert: { ...d, isDeleted: false } }, { upsert: true, new: true });
      destMap.set(d.slug, doc);
    }
  }
  if (shouldRun('packages') || shouldRun('enquiries')) {
    for (const p of buildDemoPackages(destMap)) {
      const doc = await TravelPackage.findOneAndUpdate({ slug: p.slug }, { $setOnInsert: { ...p, isDeleted: false } }, { upsert: true, new: true });
      pkgMap.set(p.slug, doc);
    }
  }
  if (shouldRun('blogs')) {
    for (const b of DEMO_BLOGS) {
      await BlogPost.findOneAndUpdate({ slug: b.slug }, { $setOnInsert: { ...b, authorName: 'Travel Editorial (Demo)', publishDate: new Date(), isDeleted: false } }, { upsert: true });
    }
  }
  if (shouldRun('guides')) {
    for (const g of DEMO_TRAVEL_GUIDES) {
      await BlogPost.findOneAndUpdate({ slug: g.slug }, { $setOnInsert: { ...g, authorName: 'Travel Editorial (Demo)', publishDate: new Date(), isDeleted: false } }, { upsert: true });
    }
  }
  if (shouldRun('about')) {
    await Page.findOneAndUpdate({ slug: DEMO_ABOUT_PAGE.slug }, { $setOnInsert: { ...DEMO_ABOUT_PAGE, isDeleted: false } }, { upsert: true });
  }
  if (shouldRun('pages')) {
    for (const pg of DEMO_CMS_PAGES) {
      const { order, placement, ...rest } = pg;
      await Page.findOneAndUpdate(
        { slug: pg.slug },
        {
          $setOnInsert: { ...rest, isDeleted: false },
          $set: { order, placement },
        },
        { upsert: true }
      );
    }
  }
  if (shouldRun('sliders')) {
    for (const s of DEMO_SLIDERS_SPEC) {
      const url = DEMO_IMAGE_MANIFEST.sliders[s.key];
      if (!url) { console.log(`[TravelDemoSeed] SKIP Slider "${s.title}" — missing verified mediaUrl.`); continue; }
      await Slider.findOneAndUpdate({ title: s.title }, { $setOnInsert: { ...s, mediaType: 'image', mediaUrl: url, status: 'active' } }, { upsert: true });
    }
  }
  if (shouldRun('popup')) {
    await Popup.findOneAndUpdate({ title: DEMO_POPUP.title }, { $setOnInsert: DEMO_POPUP }, { upsert: true });
  }
  if (shouldRun('testimonials')) {
    for (const t of DEMO_TESTIMONIALS) {
      await Testimonial.findOneAndUpdate({ clientName: t.clientName }, { $setOnInsert: t }, { upsert: true });
    }
  }
  if (shouldRun('team')) {
    for (const m of DEMO_TEAM) {
      await TeamMember.findOneAndUpdate({ name: m.name }, { $setOnInsert: m }, { upsert: true });
    }
  }
  if (shouldRun('partners')) {
    for (const p of DEMO_PARTNERS_SPEC) {
      const logo = DEMO_IMAGE_MANIFEST.partners[p.key];
      if (!logo) { console.log(`[TravelDemoSeed] SKIP Partner "${p.name}" — missing verified logo.`); continue; }
      await Partner.findOneAndUpdate({ name: p.name }, { $setOnInsert: { ...p, logo, status: 'active' } }, { upsert: true });
    }
  }
  if (shouldRun('faqs')) {
    for (const f of DEMO_FAQS) {
      await FAQ.findOneAndUpdate({ question: f.question }, { $setOnInsert: f }, { upsert: true });
    }
  }
  if (shouldRun('enquiries')) {
    for (const e of buildDemoEnquiries(pkgMap)) {
      await ContactSubmission.findOneAndUpdate({ email: e.email, subject: e.subject }, { $setOnInsert: e }, { upsert: true });
    }
  }
  if (shouldRun('settings')) {
    await SiteSettings.findOneAndUpdate(
      { key: 'global' },
      {
        $setOnInsert: {
          key: 'global',
          siteName: 'Travel Solution (Demo)',
          siteTagline: 'Discover the World. Experience More.',
          primaryColor: '#0D9488',
          secondaryColor: '#0EA5E9',
          contactEmail: 'hello@example.com',
          contactPhone: '',
          address: '',
          socialLinks: {},
          footerDescription: 'Demo travel agency profile. Replace with verified brand details in Admin → Site Settings.',
          copyrightText: `© ${new Date().getFullYear()} Travel Solution (Demo). All rights reserved.`,
        },
      },
      { upsert: true }
    );
    await NavigationMenu.findOneAndUpdate(
      { location: 'header' },
      {
        $setOnInsert: {
          location: 'header',
          title: 'Primary Header Navigation',
          items: [
            { label: 'Home', url: '/', order: 0 },
            { label: 'Destinations', url: '/destinations', order: 1 },
            { label: 'Tour Packages', url: '/packages', order: 2 },
            { label: 'Travel Guides', url: '/blog', order: 3 },
            { label: 'Gallery', url: '/gallery', order: 4 },
            { label: 'About', url: '/about', order: 5 },
            { label: 'Plan a Trip', url: '/contact', order: 6 },
          ],
        },
      },
      { upsert: true }
    );
  }

  console.log('[TravelDemoSeed] Complete.');
}

if (process.argv[1]?.endsWith('seedTravelDemo.js')) {
  run()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[TravelDemoSeed Error]', err.message);
      process.exit(1);
    });
}
