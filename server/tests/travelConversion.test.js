import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { Destination } from '../src/models/Destination.js';
import { TravelPackage } from '../src/models/TravelPackage.js';
import { PackageCategory } from '../src/models/PackageCategory.js';
import { ContactSubmission } from '../src/models/ContactSubmission.js';
import { SeoAuditLog } from '../src/models/SeoAuditLog.js';
import { AiSettings } from '../src/models/AiSettings.js';
import { validatePackagePayload } from '../src/controllers/packagesController.js';
import { normalizeSlug } from '../src/controllers/destinationsController.js';
import destinationsRoutes from '../src/routes/destinationsRoutes.js';
import packagesRoutes from '../src/routes/packagesRoutes.js';
import { MODULE_DEFINITIONS } from '../src/services/crmToolsService.js';
import { detectAssistantCrudIntent } from '../src/services/crmWriteDispatcher.js';

const validDestId = new mongoose.Types.ObjectId().toString();
const otherDestId = new mongoose.Types.ObjectId().toString();

test('normalizeSlug produces safe lowercase kebab slugs', () => {
  assert.equal(normalizeSlug('Kathmandu Valley & Hills!'), 'kathmandu-valley-hills');
  assert.equal(normalizeSlug('', 'Fallback Title'), 'fallback-title');
});

test('Destination schema enforces required fields and status enum', () => {
  const err = new Destination({}).validateSync();
  assert.ok(err.errors.title);
  assert.ok(err.errors.slug);
  assert.ok(new Destination({ title: 'T', slug: 't', status: 'live' }).validateSync().errors.status);
  assert.equal(new Destination({ title: 'Pokhara', slug: 'pokhara', status: 'draft' }).validateSync(), undefined);
});

test('TravelPackage schema enforces primaryDestination and enums', () => {
  assert.ok(new TravelPackage({ title: 'Trip', slug: 'trip' }).validateSync().errors.primaryDestination);
  assert.ok(new TravelPackage({ title: 'Trip', slug: 'trip', primaryDestination: validDestId, difficulty: 'bad' }).validateSync().errors.difficulty);
  assert.equal(new TravelPackage({ title: 'Trip', slug: 'trip', primaryDestination: validDestId, status: 'draft' }).validateSync(), undefined);
});

test('validatePackagePayload allows drafts without price and enforces publish rules', () => {
  const draft = validatePackagePayload({ title: 'Draft', primaryDestination: validDestId, status: 'draft' });
  assert.deepEqual(draft.errors, []);
  const bad = validatePackagePayload({
    title: 'Bad', primaryDestination: validDestId, additionalDestinations: [validDestId, otherDestId],
    durationDays: 0, durationNights: -1, startingPrice: -5, currency: 'US',
    groupSize: { min: 10, max: 4 }, difficulty: 'bad',
    itinerary: [{ dayNumber: 1, title: 'A' }, { dayNumber: 1, title: 'B' }],
    status: 'published',
  });
  assert.ok(bad.errors.length >= 7);
});

test('Static Express routes precede /:id routes', () => {
  const destPaths = destinationsRoutes.stack.filter((l) => l.route).map((l) => l.route.path);
  assert.ok(destPaths.indexOf('/meta/locations') < destPaths.indexOf('/:id'));
  const pkgPaths = packagesRoutes.stack.filter((l) => l.route).map((l) => l.route.path);
  assert.ok(pkgPaths.indexOf('/dashboard') < pkgPaths.indexOf('/:id'));
  assert.ok(pkgPaths.indexOf('/categories') < pkgPaths.indexOf('/:id'));
  assert.ok(pkgPaths.indexOf('/bulk') < pkgPaths.indexOf('/:id'));
});

test('ContactSubmission, PackageCategory, SeoAuditLog, AiSettings, and AI dispatcher support travel modules', () => {
  assert.equal(new ContactSubmission({ name: 'A', email: 'a@example.com', message: 'Hi', travelerCount: 2 }).validateSync(), undefined);
  assert.equal(new PackageCategory({ name: 'Trekking', slug: 'trekking' }).validateSync(), undefined);
  assert.ok(SeoAuditLog.schema.path('breakdown.destinations.total'));
  assert.ok(SeoAuditLog.schema.path('breakdown.packages.total'));
  const ai = new AiSettings({});
  assert.ok(ai.enabledModules.includes('destination'));
  assert.ok(ai.enabledModules.includes('package'));
  assert.ok(MODULE_DEFINITIONS.destination);
  assert.ok(MODULE_DEFINITIONS.package);
  assert.ok(MODULE_DEFINITIONS.project);
  assert.equal(detectAssistantCrudIntent('Create a destination in Nepal', ['destination', 'package']).primaryModule, 'destination');
  assert.equal(detectAssistantCrudIntent('Draft a 5-day tour package', ['destination', 'package']).primaryModule, 'package');
});

