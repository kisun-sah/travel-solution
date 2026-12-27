import mongoose from 'mongoose';
import { Destination } from '../models/Destination.js';
import { PackageCategory } from '../models/PackageCategory.js';
import {
  TRAVEL_PACKAGE_DIFFICULTIES,
  TRAVEL_PACKAGE_PRICE_UNITS,
  TRAVEL_PACKAGE_STATUSES,
  TravelPackage,
} from '../models/TravelPackage.js';
import { recordAudit } from '../services/auditService.js';
import { sanitizeRichHtml } from '../utils/htmlSanitizer.js';
import { getFullMediaUrl } from './mediaController.js';
import { invalidateSitemapCache } from './seoController.js';

export function normalizeSlug(raw, fallback = '') {
  return String(raw || fallback || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isSafeUrl(url) {
  if (!url) return true;
  const trimmed = String(url).trim();
  if (!trimmed) return true;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  return /^(https?:\/\/|\/uploads\/|\/assets\/|\/)/i.test(trimmed);
}

function isValidObjectId(val) {
  return typeof val === 'string' && mongoose.Types.ObjectId.isValid(val);
}

function sanitizeStringList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => String(item || '').trim())
    .filter(Boolean);
}

function sanitizeHighlights(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && String(item.title || '').trim())
    .map((item, idx) => ({
      title: String(item.title).trim(),
      description: String(item.description || '').trim(),
      order: Number.isFinite(Number(item.order)) ? Number(item.order) : idx + 1,
    }))
    .sort((a, b) => a.order - b.order);
}

function sanitizeGallery(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && String(item.url || '').trim() && isSafeUrl(item.url))
    .map((item, idx) => ({
      url: String(item.url).trim(),
      caption: String(item.caption || '').trim(),
      altText: String(item.altText || '').trim(),
      order: Number.isFinite(Number(item.order)) ? Number(item.order) : idx + 1,
    }))
    .sort((a, b) => a.order - b.order);
}

function sanitizeReviews(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && String(item.travelerName || '').trim() && String(item.quote || '').trim())
    .map((item) => {
      const numericRating = Number(item.rating);
      const rating = Number.isFinite(numericRating) ? Math.min(5, Math.max(1, numericRating)) : 5;
      return {
        travelerName: String(item.travelerName).trim(),
        travelerOrigin: String(item.travelerOrigin || '').trim(),
        rating,
        quote: String(item.quote).trim(),
        tripDate: String(item.tripDate || '').trim(),
        reviewerPhoto: isSafeUrl(item.reviewerPhoto) ? String(item.reviewerPhoto || '').trim() : '',
        isFeatured: Boolean(item.isFeatured),
      };
    });
}

function sanitizeFaqs(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && String(item.question || '').trim() && String(item.answer || '').trim())
    .map((item, idx) => ({
      question: String(item.question).trim(),
      answer: String(item.answer).trim(),
      order: Number.isFinite(Number(item.order)) ? Number(item.order) : idx + 1,
    }))
    .sort((a, b) => a.order - b.order);
}

/**
 * Pure validator/normalizer for TravelPackage payloads.
 * Returns `{ errors: string[], data: object }` without touching the database.
 */
export function validatePackagePayload(body = {}, { isUpdate = false, existing = null } = {}) {
  const errors = [];
  const merged = existing ? { ...existing, ...body } : { ...body };

  const title = merged.title !== undefined ? String(merged.title || '').trim() : '';
  if (!isUpdate || body.title !== undefined) {
    if (!title) errors.push('Package title is required.');
  }

  const slug =
    body.slug !== undefined
      ? normalizeSlug(body.slug, title)
      : existing
        ? existing.slug
        : normalizeSlug('', title);
  if (!slug) {
    errors.push('Package slug is required.');
  }

  const status = merged.status !== undefined ? String(merged.status || 'draft').trim() : 'draft';
  if (!TRAVEL_PACKAGE_STATUSES.includes(status)) {
    errors.push(`Invalid status "${status}". Allowed: ${TRAVEL_PACKAGE_STATUSES.join(', ')}.`);
  }

  const difficulty = merged.difficulty !== undefined ? String(merged.difficulty || '').trim().toLowerCase() : '';
  if (!TRAVEL_PACKAGE_DIFFICULTIES.includes(difficulty)) {
    errors.push(`Invalid difficulty "${difficulty}". Allowed: easy, moderate, challenging, extreme.`);
  }

  const priceUnit = merged.priceUnit !== undefined ? String(merged.priceUnit || 'per person').trim() : 'per person';
  if (!TRAVEL_PACKAGE_PRICE_UNITS.includes(priceUnit)) {
    errors.push(`Invalid price unit "${priceUnit}". Allowed: ${TRAVEL_PACKAGE_PRICE_UNITS.join(', ')}.`);
  }

  const currency = merged.currency !== undefined ? String(merged.currency || 'USD').trim().toUpperCase() : 'USD';
  if (!/^[A-Z]{3}$/.test(currency)) {
    errors.push('Currency must be a 3-letter ISO code (e.g., USD, EUR, NPR).');
  }

  const rawPrimaryDest = merged.primaryDestination?._id || merged.primaryDestination;
  const primaryDestinationId = rawPrimaryDest ? String(rawPrimaryDest).trim() : '';
  if (!primaryDestinationId || !isValidObjectId(primaryDestinationId)) {
    errors.push('A valid primary destination is required.');
  }

  const rawAdditional = Array.isArray(merged.additionalDestinations) ? merged.additionalDestinations : [];
  const seenAdditional = new Set();
  const additionalDestinationIds = [];
  for (const entry of rawAdditional) {
    const idStr = String(entry?._id || entry || '').trim();
    if (!idStr) continue;
    if (!isValidObjectId(idStr)) {
      errors.push(`Invalid additional destination reference "${idStr}".`);
      continue;
    }
    if (idStr === primaryDestinationId) {
      errors.push('Primary destination cannot be duplicated in additional stops.');
      continue;
    }
    if (!seenAdditional.has(idStr)) {
      seenAdditional.add(idStr);
      additionalDestinationIds.push(idStr);
    }
  }

  const durationDays =
    merged.durationDays === undefined || merged.durationDays === null || merged.durationDays === ''
      ? existing?.durationDays ?? 1
      : Number(merged.durationDays);
  if (!Number.isFinite(durationDays) || !Number.isInteger(durationDays) || durationDays < 1) {
    errors.push('Duration days must be a positive whole number (>= 1).');
  }

  const durationNights =
    merged.durationNights === undefined || merged.durationNights === null || merged.durationNights === ''
      ? existing?.durationNights ?? 0
      : Number(merged.durationNights);
  if (!Number.isFinite(durationNights) || !Number.isInteger(durationNights) || durationNights < 0) {
    errors.push('Duration nights must be a non-negative whole number (>= 0).');
  }

  let startingPrice = null;
  if (merged.startingPrice !== undefined && merged.startingPrice !== null && merged.startingPrice !== '') {
    const parsedPrice = Number(merged.startingPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      errors.push('Starting price must be a non-negative number.');
    } else {
      startingPrice = parsedPrice;
    }
  }

  const rawGroupMin = merged.groupSize?.min;
  const rawGroupMax = merged.groupSize?.max;
  const groupMin =
    rawGroupMin === undefined || rawGroupMin === null || rawGroupMin === '' ? null : Number(rawGroupMin);
  const groupMax =
    rawGroupMax === undefined || rawGroupMax === null || rawGroupMax === '' ? null : Number(rawGroupMax);
  if (groupMin !== null && (!Number.isFinite(groupMin) || !Number.isInteger(groupMin) || groupMin < 1)) {
    errors.push('Minimum group size must be a whole number >= 1.');
  }
  if (groupMax !== null && (!Number.isFinite(groupMax) || !Number.isInteger(groupMax) || groupMax < 1)) {
    errors.push('Maximum group size must be a whole number >= 1.');
  }
  if (groupMin !== null && groupMax !== null && groupMin > groupMax) {
    errors.push('Minimum group size cannot exceed maximum group size.');
  }

  // Itinerary validation: positive unique dayNumber & title
  const rawItinerary = Array.isArray(merged.itinerary) ? merged.itinerary : [];
  const itinerary = [];
  const seenDays = new Set();
  for (let i = 0; i < rawItinerary.length; i += 1) {
    const item = rawItinerary[i];
    if (!item) continue;
    const dayNum = Number(item.dayNumber);
    const dayTitle = String(item.title || '').trim();
    if (!Number.isFinite(dayNum) || !Number.isInteger(dayNum) || dayNum < 1) {
      errors.push(`Itinerary item #${i + 1} must have a valid positive day number (>= 1).`);
      continue;
    }
    if (seenDays.has(dayNum)) {
      errors.push(`Duplicate itinerary day number: Day ${dayNum}. Each day must be unique.`);
      continue;
    }
    seenDays.add(dayNum);
    if (!dayTitle) {
      errors.push(`Itinerary Day ${dayNum} requires a title.`);
      continue;
    }
    itinerary.push({
      dayNumber: dayNum,
      title: dayTitle,
      description: sanitizeRichHtml(String(item.description || '')),
      meals: String(item.meals || '').trim(),
      accommodation: String(item.accommodation || '').trim(),
    });
  }
  itinerary.sort((a, b) => a.dayNumber - b.dayNumber);

  const featuredImage = String(merged.featuredImage || '').trim();
  if (featuredImage && !isSafeUrl(featuredImage)) {
    errors.push('Featured image must be a valid image URL or local upload path.');
  }

  const shortDescription = String(merged.shortDescription || '').trim();
  const fullDescription = sanitizeRichHtml(String(merged.fullDescription || ''));

  // Minimum publish requirements
  if (status === 'published') {
    if (!shortDescription && !fullDescription) {
      errors.push('Publishing a package requires a short description or full overview.');
    }
  }

  const data = {
    title,
    slug,
    shortDescription,
    fullDescription,
    category: String(merged.category || '').trim(),
    tripStyle: String(merged.tripStyle || '').trim(),
    primaryDestination: primaryDestinationId || undefined,
    additionalDestinations: additionalDestinationIds,
    durationDays,
    durationNights,
    startingPrice,
    currency,
    priceUnit,
    groupSize: { min: groupMin, max: groupMax },
    difficulty,
    highlights: sanitizeHighlights(merged.highlights),
    itinerary,
    inclusions: sanitizeStringList(merged.inclusions),
    exclusions: sanitizeStringList(merged.exclusions),
    departureInfo: String(merged.departureInfo || '').trim(),
    featuredImage,
    gallery: sanitizeGallery(merged.gallery),
    reviews: sanitizeReviews(merged.reviews),
    faqs: sanitizeFaqs(merged.faqs),
    enquiryCtaLabel: String(merged.enquiryCtaLabel || 'Enquire About This Package').trim() || 'Enquire About This Package',
    status,
    isFeatured: Boolean(merged.isFeatured),
    order: Number.isFinite(Number(merged.order)) ? Number(merged.order) : 0,
    seo: {
      title: String(merged.seo?.title || '').trim(),
      metaDescription: String(merged.seo?.metaDescription || '').trim(),
      canonicalUrl: String(merged.seo?.canonicalUrl || '').trim(),
      robots: String(merged.seo?.robots || 'index, follow').trim() || 'index, follow',
      ogTitle: String(merged.seo?.ogTitle || '').trim(),
      ogDescription: String(merged.seo?.ogDescription || '').trim(),
      ogImage: isSafeUrl(merged.seo?.ogImage) ? String(merged.seo?.ogImage || '').trim() : '',
      structuredData: String(merged.seo?.structuredData || '').trim(),
    },
  };

  return { errors, data };
}

function formatPackageMedia(req, doc, { resolvePublic = false } = {}) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : { ...doc };

  const resolveUrl = (raw) => {
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (resolvePublic) {
      const localMatch = trimmed.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/uploads\/.+)$/i);
      if (localMatch) return getFullMediaUrl(req, localMatch[1]);
    }
    return getFullMediaUrl(req, trimmed);
  };

  if (obj.featuredImage) {
    obj.featuredImage = resolveUrl(obj.featuredImage);
  }
  if (Array.isArray(obj.gallery)) {
    obj.gallery = obj.gallery
      .map((g) => ({ ...g, url: resolveUrl(g.url) }))
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  }
  if (Array.isArray(obj.reviews)) {
    obj.reviews = obj.reviews.map((r) => ({
      ...r,
      reviewerPhoto: r.reviewerPhoto ? resolveUrl(r.reviewerPhoto) : '',
    }));
  }
  if (obj.seo?.ogImage) {
    obj.seo.ogImage = resolveUrl(obj.seo.ogImage);
  }
  if (resolvePublic && Array.isArray(obj.additionalDestinations)) {
    obj.additionalDestinations = obj.additionalDestinations.filter(
      (d) => d && d.status === 'published' && d.isDeleted !== true
    );
  }
  return obj;
}

async function verifyDestinationReferences(primaryId, additionalIds, targetStatus) {
  const destIdsToFetch = [primaryId, ...additionalIds];
  const docs = await Destination.find({
    _id: { $in: destIdsToFetch },
    isDeleted: false,
  })
    .select('_id title slug status country region')
    .lean();

  const docMap = new Map(docs.map((d) => [String(d._id), d]));
  const primaryDoc = docMap.get(String(primaryId));
  if (!primaryDoc) {
    return {
      ok: false,
      code: 'INVALID_DESTINATION',
      message: 'Selected primary destination does not exist or has been deleted.',
    };
  }

  for (const addId of additionalIds) {
    if (!docMap.has(String(addId))) {
      return {
        ok: false,
        code: 'INVALID_DESTINATION',
        message: 'One or more additional destination stops do not exist or have been deleted.',
      };
    }
  }

  if (targetStatus === 'published' && primaryDoc.status !== 'published') {
    return {
      ok: false,
      code: 'PRIMARY_DESTINATION_UNPUBLISHED',
      message: `Cannot publish this package while its primary destination "${primaryDoc.title}" is ${primaryDoc.status}. Publish the destination first.`,
    };
  }

  return { ok: true, primaryDoc };
}

// ---------- Admin Dashboard ----------

export async function getPackagesDashboardStats(req, res, next) {
  try {
    const base = { isDeleted: false };
    const [totalPackages, publishedCount, draftCount, archivedCount, featuredCount, totalCategories] =
      await Promise.all([
        TravelPackage.countDocuments(base),
        TravelPackage.countDocuments({ ...base, status: 'published' }),
        TravelPackage.countDocuments({ ...base, status: 'draft' }),
        TravelPackage.countDocuments({ ...base, status: 'archived' }),
        TravelPackage.countDocuments({ ...base, isFeatured: true }),
        PackageCategory.countDocuments({ isDeleted: false }),
      ]);

    res.status(200).json({
      success: true,
      data: {
        totalPackages,
        publishedCount,
        draftCount,
        archivedCount,
        featuredCount,
        totalCategories,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ---------- Admin Package Categories ----------

export async function listPackageCategories(req, res, next) {
  try {
    const filter = { isDeleted: false };
    if (req.query.status && ['active', 'inactive'].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const categories = await PackageCategory.find(filter).sort({ order: 1, name: 1 }).lean();

    const usageCounts = await TravelPackage.aggregate([
      { $match: { isDeleted: false, category: { $ne: '' } } },
      { $group: { _id: { $toLower: '$category' }, count: { $sum: 1 } } },
    ]);
    const usageMap = new Map(usageCounts.map((u) => [u._id, u.count]));

    const data = categories.map((cat) => ({
      ...cat,
      packageCount:
        (usageMap.get(String(cat.slug || '').toLowerCase()) || 0) +
        (String(cat.name || '').toLowerCase() !== String(cat.slug || '').toLowerCase()
          ? usageMap.get(String(cat.name || '').toLowerCase()) || 0
          : 0),
    }));

    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createPackageCategory(req, res, next) {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Category name is required.' },
      });
    }
    const slug = normalizeSlug(req.body.slug, name);
    if (!slug) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Category slug is required.' },
      });
    }

    const duplicate = await PackageCategory.findOne({ slug, isDeleted: false });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        error: { code: 'DUPLICATE_SLUG', message: `Category slug "${slug}" is already in use.` },
      });
    }

    const category = await PackageCategory.create({
      name,
      slug,
      description: String(req.body.description || '').trim(),
      icon: String(req.body.icon || 'Compass').trim() || 'Compass',
      status: ['active', 'inactive'].includes(req.body.status) ? req.body.status : 'active',
      order: Number.isFinite(Number(req.body.order)) ? Number(req.body.order) : 0,
    });

    await recordAudit(req, {
      action: 'package_category.create',
      resourceType: 'PackageCategory',
      resourceId: category._id,
      details: { name: category.name, slug: category.slug },
    });

    res.status(201).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
}

export async function updatePackageCategory(req, res, next) {
  try {
    const category = await PackageCategory.findOne({ _id: req.params.id, isDeleted: false });
    if (!category) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Package category not found.' },
      });
    }

    const nextName = req.body.name !== undefined ? String(req.body.name || '').trim() : category.name;
    if (!nextName) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Category name is required.' },
      });
    }
    const nextSlug = req.body.slug !== undefined ? normalizeSlug(req.body.slug, nextName) : category.slug;
    if (!nextSlug) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Category slug is required.' },
      });
    }

    if (nextSlug !== category.slug) {
      const duplicate = await PackageCategory.findOne({
        slug: nextSlug,
        isDeleted: false,
        _id: { $ne: category._id },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          error: { code: 'DUPLICATE_SLUG', message: `Category slug "${nextSlug}" is already in use.` },
        });
      }
    }

    category.name = nextName;
    category.slug = nextSlug;
    if (req.body.description !== undefined) category.description = String(req.body.description || '').trim();
    if (req.body.icon !== undefined) category.icon = String(req.body.icon || 'Compass').trim() || 'Compass';
    if (req.body.status !== undefined && ['active', 'inactive'].includes(req.body.status)) {
      category.status = req.body.status;
    }
    if (req.body.order !== undefined && Number.isFinite(Number(req.body.order))) {
      category.order = Number(req.body.order);
    }

    await category.save();
    await recordAudit(req, {
      action: 'package_category.update',
      resourceType: 'PackageCategory',
      resourceId: category._id,
      details: { name: category.name, slug: category.slug },
    });

    res.status(200).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
}

export async function deletePackageCategory(req, res, next) {
  try {
    const category = await PackageCategory.findOne({ _id: req.params.id, isDeleted: false });
    if (!category) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Package category not found.' },
      });
    }

    const force = req.query.force === 'true' || req.body?.force === true;
    const refCount = await TravelPackage.countDocuments({
      isDeleted: false,
      category: {
        $in: [
          new RegExp(`^${escapeRegex(category.slug)}$`, 'i'),
          new RegExp(`^${escapeRegex(category.name)}$`, 'i'),
        ],
      },
    });

    if (refCount > 0 && !force) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'CATEGORY_IN_USE',
          message: `Cannot delete "${category.name}" because ${refCount} package(s) currently use it.`,
        },
      });
    }

    category.deletedOriginalSlug = category.slug;
    category.slug = `${category.slug}__deleted__${Date.now()}`;
    category.isDeleted = true;
    category.deletedAt = new Date();
    await category.save();

    await recordAudit(req, {
      action: 'package_category.delete',
      resourceType: 'PackageCategory',
      resourceId: category._id,
      details: { name: category.name, originalSlug: category.deletedOriginalSlug },
    });

    res.status(200).json({ success: true, data: { message: 'Package category deleted.' } });
  } catch (error) {
    next(error);
  }
}

// ---------- Admin Travel Packages CRUD ----------

export async function listPackages(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = { isDeleted: false };

    if (req.query.status && TRAVEL_PACKAGE_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.difficulty && TRAVEL_PACKAGE_DIFFICULTIES.includes(req.query.difficulty)) {
      filter.difficulty = req.query.difficulty;
    }
    if (req.query.category) {
      filter.category = new RegExp(`^${escapeRegex(String(req.query.category).trim())}$`, 'i');
    }
    if (req.query.destination && isValidObjectId(String(req.query.destination).trim())) {
      const destId = String(req.query.destination).trim();
      filter.$or = [{ primaryDestination: destId }, { additionalDestinations: destId }];
    }
    if (req.query.featured === 'true') {
      filter.isFeatured = true;
    }
    if (req.query.search) {
      const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      const searchCond = [{ title: regex }, { slug: regex }, { category: regex }, { shortDescription: regex }];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
        delete filter.$or;
      } else {
        filter.$or = searchCond;
      }
    }

    const sortKey = String(req.query.sort || 'order');
    const sortMap = {
      order: { isFeatured: -1, order: 1, updatedAt: -1 },
      newest: { createdAt: -1 },
      title: { title: 1 },
      price_asc: { startingPrice: 1, order: 1 },
      price_desc: { startingPrice: -1, order: 1 },
      duration_asc: { durationDays: 1, order: 1 },
    };
    const sort = sortMap[sortKey] || sortMap.order;

    const [total, items] = await Promise.all([
      TravelPackage.countDocuments(filter),
      TravelPackage.find(filter)
        .populate('primaryDestination', 'title slug country region status')
        .populate('additionalDestinations', 'title slug country region status')
        .select('-isDeleted -deletedAt -deletedOriginalSlug')
        .sort(sort)
        .skip(skip)
        .limit(limit),
    ]);

    const data = items.map((item) => formatPackageMedia(req, item));

    res.status(200).json({
      success: true,
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getPackageById(req, res, next) {
  try {
    const pkg = await TravelPackage.findOne({ _id: req.params.id, isDeleted: false })
      .populate('primaryDestination', 'title slug country region status')
      .populate('additionalDestinations', 'title slug country region status');

    if (!pkg) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Travel package not found.' },
      });
    }

    res.status(200).json({ success: true, data: formatPackageMedia(req, pkg) });
  } catch (error) {
    next(error);
  }
}

export async function createPackage(req, res, next) {
  try {
    const { errors, data } = validatePackagePayload(req.body, { isUpdate: false });
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: errors[0], details: errors },
      });
    }

    const existingSlug = await TravelPackage.findOne({ slug: data.slug, isDeleted: false });
    if (existingSlug) {
      return res.status(409).json({
        success: false,
        error: { code: 'DUPLICATE_SLUG', message: `Slug "${data.slug}" is already used by another package.` },
      });
    }

    const destCheck = await verifyDestinationReferences(
      data.primaryDestination,
      data.additionalDestinations,
      data.status
    );
    if (!destCheck.ok) {
      return res.status(400).json({
        success: false,
        error: { code: destCheck.code, message: destCheck.message },
      });
    }

    const doc = await TravelPackage.create({
      ...data,
      publishedAt: data.status === 'published' ? new Date() : null,
      createdBy: req.user?.id || req.user?._id || null,
      updatedBy: req.user?.id || req.user?._id || null,
    });

    await doc.populate('primaryDestination', 'title slug country region status');
    await doc.populate('additionalDestinations', 'title slug country region status');

    invalidateSitemapCache();
    await recordAudit(req, {
      action: 'package.create',
      resourceType: 'TravelPackage',
      resourceId: doc._id,
      details: { title: doc.title, slug: doc.slug, status: doc.status },
    });

    res.status(201).json({ success: true, data: formatPackageMedia(req, doc) });
  } catch (error) {
    next(error);
  }
}

export async function updatePackage(req, res, next) {
  try {
    const existing = await TravelPackage.findOne({ _id: req.params.id, isDeleted: false });
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Travel package not found.' },
      });
    }

    const { errors, data } = validatePackagePayload(req.body, {
      isUpdate: true,
      existing: existing.toObject(),
    });
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: errors[0], details: errors },
      });
    }

    if (data.slug !== existing.slug) {
      const duplicate = await TravelPackage.findOne({
        slug: data.slug,
        isDeleted: false,
        _id: { $ne: existing._id },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          error: { code: 'DUPLICATE_SLUG', message: `Slug "${data.slug}" is already used by another package.` },
        });
      }
    }

    const destCheck = await verifyDestinationReferences(
      data.primaryDestination,
      data.additionalDestinations,
      data.status
    );
    if (!destCheck.ok) {
      return res.status(400).json({
        success: false,
        error: { code: destCheck.code, message: destCheck.message },
      });
    }

    const wasPublished = existing.status === 'published';
    Object.assign(existing, data);
    if (data.status === 'published' && (!wasPublished || !existing.publishedAt)) {
      existing.publishedAt = new Date();
    }
    existing.updatedBy = req.user?.id || req.user?._id || existing.updatedBy;

    await existing.save();
    await existing.populate('primaryDestination', 'title slug country region status');
    await existing.populate('additionalDestinations', 'title slug country region status');

    invalidateSitemapCache();
    await recordAudit(req, {
      action: 'package.update',
      resourceType: 'TravelPackage',
      resourceId: existing._id,
      details: { title: existing.title, slug: existing.slug, status: existing.status },
    });

    res.status(200).json({ success: true, data: formatPackageMedia(req, existing) });
  } catch (error) {
    next(error);
  }
}

export async function duplicatePackage(req, res, next) {
  try {
    const source = await TravelPackage.findOne({ _id: req.params.id, isDeleted: false }).lean();
    if (!source) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Source package not found.' },
      });
    }

    const baseSlug = `${source.slug}-copy`;
    let candidateSlug = baseSlug;
    let counter = 2;
    while (await TravelPackage.exists({ slug: candidateSlug })) {
      candidateSlug = `${baseSlug}-${counter}`;
      counter += 1;
    }

    const {
      _id,
      createdAt,
      updatedAt,
      __v,
      deletedAt,
      deletedOriginalSlug,
      isDeleted,
      publishedAt,
      ...rest
    } = source;

    const copyDoc = await TravelPackage.create({
      ...rest,
      title: `${source.title} (Copy)`,
      slug: candidateSlug,
      status: 'draft',
      isFeatured: false,
      publishedAt: null,
      isDeleted: false,
      createdBy: req.user?.id || req.user?._id || null,
      updatedBy: req.user?.id || req.user?._id || null,
    });

    await copyDoc.populate('primaryDestination', 'title slug country region status');

    await recordAudit(req, {
      action: 'package.duplicate',
      resourceType: 'TravelPackage',
      resourceId: copyDoc._id,
      details: { sourceId: source._id, title: copyDoc.title, slug: copyDoc.slug },
    });

    res.status(201).json({ success: true, data: formatPackageMedia(req, copyDoc) });
  } catch (error) {
    next(error);
  }
}

export async function bulkPackages(req, res, next) {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.filter(isValidObjectId) : [];
    const action = String(req.body.action || '').trim().toLowerCase();
    const targetStatus = req.body.status || req.body.payload?.status;

    if (ids.length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Provide at least one valid package ID.' },
      });
    }

    if (action === 'delete') {
      const docs = await TravelPackage.find({ _id: { $in: ids }, isDeleted: false });
      const now = Date.now();
      for (let i = 0; i < docs.length; i += 1) {
        const doc = docs[i];
        doc.deletedOriginalSlug = doc.slug;
        doc.slug = `${doc.slug}__deleted__${now}_${i}`;
        doc.isDeleted = true;
        doc.deletedAt = new Date();
        doc.updatedBy = req.user?.id || req.user?._id || doc.updatedBy;
        await doc.save();
      }
      invalidateSitemapCache();
      await recordAudit(req, {
        action: 'package.bulk_delete',
        resourceType: 'TravelPackage',
        details: { count: docs.length, ids },
      });
      return res.status(200).json({
        success: true,
        data: { updatedCount: docs.length, action: 'delete' },
      });
    }

    if (action === 'featured' || action === 'unfeatured') {
      const isFeatured = action === 'featured';
      const result = await TravelPackage.updateMany(
        { _id: { $in: ids }, isDeleted: false },
        {
          $set: {
            isFeatured,
            updatedBy: req.user?.id || req.user?._id || null,
          },
        }
      );
      await recordAudit(req, {
        action: 'package.bulk_feature',
        resourceType: 'TravelPackage',
        details: { ids, isFeatured },
      });
      return res.status(200).json({
        success: true,
        data: { updatedCount: result.modifiedCount ?? result.nModified ?? 0, isFeatured },
      });
    }

    if (!targetStatus || !TRAVEL_PACKAGE_STATUSES.includes(targetStatus)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `Invalid bulk status or action. Allowed statuses: ${TRAVEL_PACKAGE_STATUSES.join(', ')}.`,
        },
      });
    }

    if (targetStatus === 'published') {
      const pkgs = await TravelPackage.find({ _id: { $in: ids }, isDeleted: false })
        .populate('primaryDestination', 'title status isDeleted')
        .lean();

      const blocked = pkgs.filter(
        (p) =>
          !p.primaryDestination ||
          p.primaryDestination.isDeleted ||
          p.primaryDestination.status !== 'published' ||
          (!p.shortDescription && !p.fullDescription)
      );

      if (blocked.length > 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'BULK_PUBLISH_BLOCKED',
            message: `${blocked.length} selected package(s) cannot be published because their primary destination is unpublished or description is empty.`,
            blockedIds: blocked.map((b) => b._id),
          },
        });
      }
    }

    const updateSet = {
      status: targetStatus,
      updatedBy: req.user?.id || req.user?._id || null,
    };
    if (targetStatus === 'published') {
      updateSet.publishedAt = new Date();
    }

    const result = await TravelPackage.updateMany(
      { _id: { $in: ids }, isDeleted: false },
      { $set: updateSet }
    );

    invalidateSitemapCache();
    await recordAudit(req, {
      action: 'package.bulk_status',
      resourceType: 'TravelPackage',
      details: { ids, status: targetStatus },
    });

    res.status(200).json({
      success: true,
      data: {
        updatedCount: result.modifiedCount ?? result.nModified ?? 0,
        status: targetStatus,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function deletePackage(req, res, next) {
  try {
    const pkg = await TravelPackage.findOne({ _id: req.params.id, isDeleted: false });
    if (!pkg) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Travel package not found.' },
      });
    }

    pkg.deletedOriginalSlug = pkg.slug;
    pkg.slug = `${pkg.slug}__deleted__${Date.now()}`;
    pkg.isDeleted = true;
    pkg.deletedAt = new Date();
    pkg.updatedBy = req.user?.id || req.user?._id || pkg.updatedBy;
    await pkg.save();

    invalidateSitemapCache();
    await recordAudit(req, {
      action: 'package.delete',
      resourceType: 'TravelPackage',
      resourceId: pkg._id,
      details: { title: pkg.title, originalSlug: pkg.deletedOriginalSlug },
    });

    res.status(200).json({ success: true, data: { message: 'Travel package deleted.' } });
  } catch (error) {
    next(error);
  }
}

// ---------- Public Travel Packages Endpoints ----------

export async function getPublicPackages(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    // Only packages whose primaryDestination is ALSO published and non-deleted may appear publicly.
    const publishedDestinations = await Destination.find({ status: 'published', isDeleted: false })
      .select('_id title slug country region')
      .sort({ order: 1, title: 1 })
      .lean();
    const validDestIds = publishedDestinations.map((d) => d._id);

    const filter = {
      status: 'published',
      isDeleted: false,
      primaryDestination: { $in: validDestIds },
    };

    if (req.query.destination) {
      const destQuery = String(req.query.destination).trim();
      const matchedDest = publishedDestinations.find(
        (d) => String(d._id) === destQuery || String(d.slug).toLowerCase() === destQuery.toLowerCase()
      );
      if (!matchedDest) {
        return res.status(200).json({
          success: true,
          data: [],
          meta: {
            page,
            limit,
            total: 0,
            totalPages: 1,
            filters: {
              categories: [],
              difficulties: [],
              destinations: publishedDestinations,
            },
          },
        });
      }
      filter.$or = [{ primaryDestination: matchedDest._id }, { additionalDestinations: matchedDest._id }];
    }

    if (req.query.category && req.query.category !== 'all') {
      filter.category = new RegExp(`^${escapeRegex(String(req.query.category).trim())}$`, 'i');
    }

    if (req.query.difficulty && req.query.difficulty !== 'all') {
      const diff = String(req.query.difficulty).trim().toLowerCase();
      if (TRAVEL_PACKAGE_DIFFICULTIES.includes(diff) && diff) {
        filter.difficulty = diff;
      }
    }

    if (req.query.tripStyle) {
      filter.tripStyle = new RegExp(`^${escapeRegex(String(req.query.tripStyle).trim())}$`, 'i');
    }

    if (req.query.featured === 'true') {
      filter.isFeatured = true;
    }

    const minDays = parseInt(req.query.minDays, 10);
    const maxDays = parseInt(req.query.maxDays, 10);
    if (Number.isFinite(minDays) || Number.isFinite(maxDays)) {
      filter.durationDays = {};
      if (Number.isFinite(minDays) && minDays >= 1) filter.durationDays.$gte = minDays;
      if (Number.isFinite(maxDays) && maxDays >= 1) filter.durationDays.$lte = maxDays;
      if (Object.keys(filter.durationDays).length === 0) delete filter.durationDays;
    }

    const minPrice = Number(req.query.minPrice);
    const maxPrice = Number(req.query.maxPrice);
    if ((req.query.minPrice !== undefined && req.query.minPrice !== '' && Number.isFinite(minPrice)) ||
        (req.query.maxPrice !== undefined && req.query.maxPrice !== '' && Number.isFinite(maxPrice))) {
      filter.startingPrice = { $ne: null };
      if (req.query.minPrice !== undefined && req.query.minPrice !== '' && Number.isFinite(minPrice) && minPrice >= 0) {
        filter.startingPrice.$gte = minPrice;
      }
      if (req.query.maxPrice !== undefined && req.query.maxPrice !== '' && Number.isFinite(maxPrice) && maxPrice >= 0) {
        filter.startingPrice.$lte = maxPrice;
      }
    }

    if (req.query.search) {
      const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      const searchCond = [{ title: regex }, { shortDescription: regex }, { category: regex }, { tripStyle: regex }];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
        delete filter.$or;
      } else {
        filter.$or = searchCond;
      }
    }

    const sortKey = String(req.query.sort || 'featured');
    const sortMap = {
      featured: { isFeatured: -1, order: 1, publishedAt: -1 },
      order: { order: 1, isFeatured: -1, publishedAt: -1 },
      newest: { publishedAt: -1, createdAt: -1 },
      price_asc: { startingPrice: 1, order: 1 },
      price_desc: { startingPrice: -1, order: 1 },
      duration_asc: { durationDays: 1, order: 1 },
      duration_desc: { durationDays: -1, order: 1 },
    };
    const sort = sortMap[sortKey] || sortMap.featured;

    const basePublicScope = {
      status: 'published',
      isDeleted: false,
      primaryDestination: { $in: validDestIds },
    };

    const [total, items, activeCategories, rawCats, rawDiffs] = await Promise.all([
      TravelPackage.countDocuments(filter),
      TravelPackage.find(filter)
        .populate({
          path: 'primaryDestination',
          match: { status: 'published', isDeleted: false },
          select: 'title slug country region city',
        })
        .populate({
          path: 'additionalDestinations',
          match: { status: 'published', isDeleted: false },
          select: 'title slug country region status isDeleted',
        })
        .select(
          'title slug shortDescription category tripStyle primaryDestination additionalDestinations durationDays durationNights startingPrice currency priceUnit groupSize difficulty featuredImage enquiryCtaLabel isFeatured order publishedAt seo'
        )
        .sort(sort)
        .skip(skip)
        .limit(limit),
      PackageCategory.find({ status: 'active', isDeleted: false }).select('name slug icon').sort({ order: 1, name: 1 }).lean(),
      TravelPackage.distinct('category', basePublicScope),
      TravelPackage.distinct('difficulty', basePublicScope),
    ]);

    const visibleItems = items
      .filter((item) => Boolean(item.primaryDestination))
      .map((item) => formatPackageMedia(req, item, { resolvePublic: true }));

    const categorySet = new Set(activeCategories.map((c) => c.name));
    for (const c of rawCats || []) {
      if (c && c.trim()) categorySet.add(c.trim());
    }
    const difficulties = (rawDiffs || []).filter(Boolean);

    res.status(200).json({
      success: true,
      data: visibleItems,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        filters: {
          categories: Array.from(categorySet).sort((a, b) => a.localeCompare(b)),
          categoryRecords: activeCategories,
          difficulties,
          destinations: publishedDestinations,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublicPackageBySlug(req, res, next) {
  try {
    const cleanSlug = String(req.params.slug || '').trim().toLowerCase();
    if (!cleanSlug) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Travel package not found.' },
      });
    }

    const pkg = await TravelPackage.findOne({
      slug: cleanSlug,
      status: 'published',
      isDeleted: false,
    })
      .populate({
        path: 'primaryDestination',
        match: { status: 'published', isDeleted: false },
        select: 'title slug country region city bestSeason featuredImage',
      })
      .populate({
        path: 'additionalDestinations',
        match: { status: 'published', isDeleted: false },
        select: 'title slug country region status isDeleted',
      })
      .select('-isDeleted -deletedAt -deletedOriginalSlug -createdBy -updatedBy');

    if (!pkg || !pkg.primaryDestination) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Travel package not found.' },
      });
    }

    const formatted = formatPackageMedia(req, pkg, { resolvePublic: true });
    formatted.fullDescription = sanitizeRichHtml(formatted.fullDescription || '');
    if (Array.isArray(formatted.itinerary)) {
      formatted.itinerary = formatted.itinerary.map((day) => ({
        ...day,
        description: sanitizeRichHtml(day.description || ''),
      }));
    }

    // Related published packages (same destination or category) with published primaryDestination
    const publishedDestIds = await Destination.find({ status: 'published', isDeleted: false })
      .select('_id')
      .lean();
    const validDestIds = publishedDestIds.map((d) => d._id);

    const relatedCandidates = await TravelPackage.find({
      _id: { $ne: pkg._id },
      status: 'published',
      isDeleted: false,
      primaryDestination: { $in: validDestIds },
      $or: [
        { primaryDestination: pkg.primaryDestination._id },
        ...(pkg.category ? [{ category: new RegExp(`^${escapeRegex(pkg.category)}$`, 'i') }] : []),
      ],
    })
      .populate({
        path: 'primaryDestination',
        match: { status: 'published', isDeleted: false },
        select: 'title slug country region',
      })
      .select(
        'title slug shortDescription category durationDays durationNights startingPrice currency priceUnit difficulty featuredImage isFeatured order primaryDestination'
      )
      .sort({ isFeatured: -1, order: 1, publishedAt: -1 })
      .limit(4)
      .lean();

    const relatedPackages = relatedCandidates
      .filter((r) => Boolean(r.primaryDestination))
      .map((r) => ({
        ...r,
        featuredImage: r.featuredImage ? getFullMediaUrl(req, r.featuredImage) : '',
      }));

    res.status(200).json({
      success: true,
      data: formatted,
      relatedPackages,
    });
  } catch (error) {
    next(error);
  }
}
