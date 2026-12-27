/**
 * Explicit Dry-Run-Capable Migration Utility (Legacy Inspection Only)
 * ----------------------------------------------------------------------------
 * IMPORTANT: Original `Service` and `PortfolioItem` collections are preserved
 * untouched. This script does NOT automatically turn IT services or software
 * products into published destinations or tour packages.
 *
 * It prints a dry-run inventory and mapping report by default. Only when
 * invoked with `--apply --confirm-drafts` will it copy selected records as
 * DRAFT Destination/TravelPackage entries for manual editorial review.
 *
 * Rollback:
 *   All copied drafts are tagged with `seo.robots: "noindex, nofollow"` and
 *   prefixed slugs (`legacy-service-*` / `legacy-product-*`) so they can be
 *   safely removed without affecting original collections.
 */
import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { Service } from '../models/Service.js';
import { PortfolioItem } from '../models/PortfolioItem.js';
import { Destination } from '../models/Destination.js';
import { TravelPackage } from '../models/TravelPackage.js';

dotenv.config();

const shouldApply = process.argv.includes('--apply') && process.argv.includes('--confirm-drafts');

async function run() {
  await connectDB();

  const [services, products] = await Promise.all([
    Service.find({ isDeleted: false }).select('title slug shortDescription status').lean(),
    PortfolioItem.find({ itemType: 'product' }).select('title slug shortDescription category status').lean(),
  ]);

  console.log(`[MigrateToTravel] Found ${services.length} legacy Service record(s).`);
  console.log(`[MigrateToTravel] Found ${products.length} legacy PortfolioItem (product) record(s).`);

  if (!shouldApply) {
    console.log('\n[MigrateToTravel] DRY RUN REPORT (no database writes performed):');
    console.log('  - Legacy Service records would NOT be deleted or renamed.');
    console.log('  - Legacy PortfolioItem records (projects & products) would NOT be deleted or renamed.');
    console.log('  - To stage draft copies for manual editorial review, re-run with: --apply --confirm-drafts');
    return;
  }

  let stagedDestinations = 0;
  for (const s of services) {
    const slug = `legacy-service-${s.slug}`;
    const exists = await Destination.exists({ slug });
    if (exists) continue;
    await Destination.create({
      title: s.title,
      slug,
      shortDescription: s.shortDescription || '',
      status: 'draft',
      seo: { robots: 'noindex, nofollow' },
    });
    stagedDestinations += 1;
  }

  console.log(`[MigrateToTravel] Staged ${stagedDestinations} draft Destination record(s).`);
  console.log('[MigrateToTravel] Products require manual Primary Destination selection and were not auto-imported.');
}

if (process.argv[1]?.endsWith('migrateToTravel.js')) {
  run()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[MigrateToTravel Error]', err.message);
      process.exit(1);
    });
}
