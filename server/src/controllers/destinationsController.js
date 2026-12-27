import { Destination } from '../models/Destination.js';
import { TravelPackage } from '../models/TravelPackage.js';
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

function formatDestinationMedia(req, doc, { resolvePublic = false } = {}) {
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
      .map((g) => ({
        ...g,
        url: resolveUrl(g.url),
      }))
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  }
  if (obj.seo?.ogImage) {
    obj.seo.ogImage = resolveUrl(obj.seo.ogImage);
  }
  return obj;
}

export async function getLocationMeta(req, res, next) {
  try {
    const baseFilter = { isDeleted: false };
    const [countriesRaw, regionsRaw] = await Promise.all([
      Destination.distinct('country', baseFilter),
      Destination.distinct('region', baseFilter),
    ]);
    const countries = countriesRaw.filter(Boolean).map((c) => c.trim()).sort((a, b) => a.localeCompare(b));
    const regions = regionsRaw.filter(Boolean).map((r) => r.trim()).sort((a, b) => a.localeCompare(b));
    res.status(200).json({ success: true, data: { countries, regions } });
  } catch (error) {
    next(error);
  }
}

export async function listDestinations(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { isDeleted: false };
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }
    if (req.query.country && req.query.country !== 'all') {
      filter.country = { $regex: `^${escapeRegex(req.query.country.trim())}$`, $options: 'i' };
    }
    if (req.query.region && req.query.region !== 'all') {
      filter.region = { $regex: `^${escapeRegex(req.query.region.trim())}$`, $options: 'i' };
    }
    if (req.query.featured === 'true') {
      filter.featured = true;
    }
    if (req.query.search && req.query.search.trim()) {
      const rx = { $regex: escapeRegex(req.query.search.trim()), $options: 'i' };
      filter.$or = [
        { title: rx },
        { slug: rx },
        { shortDescription: rx },
        { country: rx },
        { region: rx },
        { city: rx },
      ];
    }

    const [total, destinations, packageCounts] = await Promise.all([
      Destination.countDocuments(filter),
      Destination.find(filter).sort({ order: 1, updatedAt: -1 }).skip(skip).limit(limit),
      TravelPackage.aggregate([
        { $match: { isDeleted: false } },
        {
          $project: {
            destIds: {
              $setUnion: [
                { $cond: [{ $ifNull: ['$primaryDestination', false] }, ['$primaryDestination'], []] },
                { $ifNull: ['$additionalDestinations', []] },
              ],
            },
            status: 1,
          },
        },
        { $unwind: '$destIds' },
        {
          $group: {
            _id: '$destIds',
            totalCount: { $sum: 1 },
            publishedCount: {
              $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const countMap = new Map(
      packageCounts.map((c) => [String(c._id), { total: c.totalCount, published: c.publishedCount }])
    );

    const data = destinations.map((d) => {
      const formatted = formatDestinationMedia(req, d);
      const counts = countMap.get(String(d._id)) || { total: 0, published: 0 };
      formatted.linkedPackagesCount = counts.total;
      formatted.publishedPackagesCount = counts.published;
      return formatted;
    });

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

export async function getDestinationById(req, res, next) {
  try {
    const dest = await Destination.findOne({ _id: req.params.id, isDeleted: false });
    if (!dest) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Destination not found.' },
      });
    }

    const linkedPackages = await TravelPackage.find({
      isDeleted: false,
      $or: [{ primaryDestination: dest._id }, { additionalDestinations: dest._id }],
    })
      .select('title slug status durationDays durationNights startingPrice currency priceUnit primaryDestination')
      .sort({ order: 1, updatedAt: -1 })
      .lean();

    const formatted = formatDestinationMedia(req, dest);
    formatted.linkedPackages = linkedPackages.map((p) => ({
      ...p,
      relationRole: String(p.primaryDestination) === String(dest._id) ? 'primary' : 'additional',
    }));

    res.status(200).json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
}

export async function createDestination(req, res, next) {
  try {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    if (!title) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Destination title is required.' },
      });
    }

    const normalizedSlug = normalizeSlug(body.slug, title);
    if (!normalizedSlug) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'A valid destination URL slug is required.' },
      });
    }

    const existing = await Destination.findOne({ slug: normalizedSlug, isDeleted: false }).lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { code: 'CONFLICT', message: `Destination with slug '${normalizedSlug}' already exists.` },
      });
    }

    if (body.mapUrl && !isSafeUrl(body.mapUrl)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Map URL uses an unsupported or unsafe protocol.' },
      });
    }

    const status = ['draft', 'published', 'archived'].includes(body.status) ? body.status : 'draft';
    if (status === 'published' && !String(body.country || '').trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Country is required before publishing a destination.' },
      });
    }

    const destination = await Destination.create({
      title,
      slug: normalizedSlug,
      shortDescription: String(body.shortDescription || '').trim(),
      content: sanitizeRichHtml(body.content || ''),
      country: String(body.country || '').trim(),
      region: String(body.region || '').trim(),
      city: String(body.city || '').trim(),
      mapUrl: String(body.mapUrl || '').trim(),
      bestSeason: String(body.bestSeason || '').trim(),
      climateNotes: String(body.climateNotes || '').trim(),
      travelTips: String(body.travelTips || '').trim(),
      highlights: sanitizeHighlights(body.highlights),
      featuredImage: isSafeUrl(body.featuredImage) ? String(body.featuredImage || '').trim() : '',
      gallery: sanitizeGallery(body.gallery),
      status,
      featured: Boolean(body.featured),
      order: Number(body.order) || 0,
      seo: body.seo && typeof body.seo === 'object' ? body.seo : {},
      createdBy: req.user?._id || null,
      updatedBy: req.user?._id || null,
    });

    invalidateSitemapCache();

    await recordAudit(req, {
      action: 'destination.create',
      resourceType: 'Destination',
      resourceId: destination._id,
      details: { title: destination.title, slug: destination.slug, status: destination.status },
    });

    res.status(201).json({ success: true, data: formatDestinationMedia(req, destination) });
  } catch (error) {
    next(error);
  }
}

export async function updateDestination(req, res, next) {
  try {
    const dest = await Destination.findOne({ _id: req.params.id, isDeleted: false });
    if (!dest) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Destination not found.' },
      });
    }

    const body = req.body || {};

    if (body.slug !== undefined) {
      const normalizedSlug = normalizeSlug(body.slug, body.title || dest.title);
      if (!normalizedSlug) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Destination slug cannot be empty.' },
        });
      }
      if (normalizedSlug !== dest.slug) {
        const conflict = await Destination.findOne({
          slug: normalizedSlug,
          _id: { $ne: dest._id },
          isDeleted: false,
        }).lean();
        if (conflict) {
          return res.status(409).json({
            success: false,
            error: { code: 'CONFLICT', message: `Slug '${normalizedSlug}' is already in use.` },
          });
        }
        dest.slug = normalizedSlug;
      }
    }

    if (body.mapUrl !== undefined && body.mapUrl && !isSafeUrl(body.mapUrl)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Map URL uses an unsupported or unsafe protocol.' },
      });
    }

    if (body.title !== undefined) {
      const trimmedTitle = String(body.title).trim();
      if (!trimmedTitle) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Destination title cannot be empty.' },
        });
      }
      dest.title = trimmedTitle;
    }
    if (body.shortDescription !== undefined) dest.shortDescription = String(body.shortDescription).trim();
    if (body.content !== undefined) dest.content = sanitizeRichHtml(body.content);
    if (body.country !== undefined) dest.country = String(body.country).trim();
    if (body.region !== undefined) dest.region = String(body.region).trim();
    if (body.city !== undefined) dest.city = String(body.city).trim();
    if (body.mapUrl !== undefined) dest.mapUrl = String(body.mapUrl).trim();
    if (body.bestSeason !== undefined) dest.bestSeason = String(body.bestSeason).trim();
    if (body.climateNotes !== undefined) dest.climateNotes = String(body.climateNotes).trim();
    if (body.travelTips !== undefined) dest.travelTips = String(body.travelTips).trim();
    if (body.highlights !== undefined) dest.highlights = sanitizeHighlights(body.highlights);
    if (body.featuredImage !== undefined) {
      dest.featuredImage = isSafeUrl(body.featuredImage) ? String(body.featuredImage).trim() : '';
    }
    if (body.gallery !== undefined) dest.gallery = sanitizeGallery(body.gallery);
    if (body.featured !== undefined) dest.featured = Boolean(body.featured);
    if (body.order !== undefined) dest.order = Number(body.order) || 0;
    if (body.seo !== undefined && typeof body.seo === 'object') dest.seo = body.seo;

    const nextStatus = body.status !== undefined ? body.status : dest.status;
    if (!['draft', 'published', 'archived'].includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: `Invalid status '${nextStatus}'.` },
      });
    }
    if (nextStatus === 'published' && !String(dest.country || '').trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Country is required before publishing a destination.' },
      });
    }

    let warning;
    if (dest.status === 'published' && nextStatus !== 'published') {
      const publishedPackageCount = await TravelPackage.countDocuments({
        isDeleted: false,
        status: 'published',
        $or: [{ primaryDestination: dest._id }, { additionalDestinations: dest._id }],
      });
      if (publishedPackageCount > 0) {
        warning = `${publishedPackageCount} published tour package(s) reference this destination and will be hidden or omit this destination publicly until republished.`;
      }
    }

    dest.status = nextStatus;
    dest.updatedBy = req.user?._id || null;
    await dest.save();

    invalidateSitemapCache();

    await recordAudit(req, {
      action: 'destination.update',
      resourceType: 'Destination',
      resourceId: dest._id,
      details: { title: dest.title, status: dest.status },
    });

    res.status(200).json({
      success: true,
      data: formatDestinationMedia(req, dest),
      ...(warning ? { warning } : {}),
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteDestination(req, res, next) {
  try {
    const dest = await Destination.findOne({ _id: req.params.id, isDeleted: false });
    if (!dest) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Destination not found.' },
      });
    }

    const referencingCount = await TravelPackage.countDocuments({
      isDeleted: false,
      $or: [{ primaryDestination: dest._id }, { additionalDestinations: dest._id }],
    });

    if (referencingCount > 0 && req.query.force !== 'true') {
      return res.status(409).json({
        success: false,
        error: {
          code: 'DESTINATION_IN_USE',
          message: `Cannot delete "${dest.title}" because ${referencingCount} tour package(s) reference it. Reassign those packages or confirm forced archive-delete.`,
          referencingCount,
        },
      });
    }

    dest.isDeleted = true;
    dest.deletedAt = new Date();
    dest.deletedOriginalSlug = dest.slug;
    dest.slug = `${dest.slug}__deleted_${Date.now()}_${dest._id.toString().slice(-4)}`;
    dest.status = 'archived';
    dest.updatedBy = req.user?._id || null;
    await dest.save();

    invalidateSitemapCache();

    await recordAudit(req, {
      action: 'destination.delete',
      resourceType: 'Destination',
      resourceId: dest._id,
      details: { title: dest.title, referencingCount },
    });

    res.status(200).json({
      success: true,
      data: { message: 'Destination deleted successfully.' },
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// PUBLIC READ-ONLY ENDPOINTS (PUBLISHED & NON-DELETED ONLY)
// ---------------------------------------------------------------------------
export async function getPublicDestinations(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const baseFilter = { status: 'published', isDeleted: false };
    const filter = { ...baseFilter };
    const conditions = [];

    if (req.query.country && req.query.country !== 'all' && req.query.country !== 'All') {
      conditions.push({ country: { $regex: `^${escapeRegex(req.query.country.trim())}$`, $options: 'i' } });
    }
    if (req.query.region && req.query.region !== 'all' && req.query.region !== 'All') {
      conditions.push({ region: { $regex: `^${escapeRegex(req.query.region.trim())}$`, $options: 'i' } });
    }
    if (req.query.featured === 'true') {
      conditions.push({ featured: true });
    }
    if (req.query.search && req.query.search.trim()) {
      const rx = { $regex: escapeRegex(req.query.search.trim()), $options: 'i' };
      conditions.push({
        $or: [
          { title: rx },
          { shortDescription: rx },
          { country: rx },
          { region: rx },
          { city: rx },
          { bestSeason: rx },
        ],
      });
    }

    if (conditions.length > 0) {
      filter.$and = conditions;
    }

    let sort = { featured: -1, order: 1, title: 1 };
    if (req.query.sort === 'newest') {
      sort = { createdAt: -1 };
    } else if (req.query.sort === 'title') {
      sort = { title: 1 };
    }

    const [total, items, countriesRaw, regionsRaw, pkgCounts] = await Promise.all([
      Destination.countDocuments(filter),
      Destination.find(filter)
        .select('title slug shortDescription country region city bestSeason featuredImage featured order seo')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Destination.distinct('country', baseFilter),
      Destination.distinct('region', baseFilter),
      TravelPackage.aggregate([
        { $match: { status: 'published', isDeleted: false } },
        {
          $project: {
            destIds: {
              $setUnion: [
                { $cond: [{ $ifNull: ['$primaryDestination', false] }, ['$primaryDestination'], []] },
                { $ifNull: ['$additionalDestinations', []] },
              ],
            },
          },
        },
        { $unwind: '$destIds' },
        { $group: { _id: '$destIds', count: { $sum: 1 } } },
      ]),
    ]);

    const pkgCountMap = new Map(pkgCounts.map((c) => [String(c._id), c.count]));
    const countries = Array.from(new Set((countriesRaw || []).filter(Boolean).map((c) => c.trim()))).sort((a, b) =>
      a.localeCompare(b)
    );
    const regions = Array.from(new Set((regionsRaw || []).filter(Boolean).map((r) => r.trim()))).sort((a, b) =>
      a.localeCompare(b)
    );

    const data = items.map((d) => {
      const formatted = formatDestinationMedia(req, d, { resolvePublic: true });
      formatted.packageCount = pkgCountMap.get(String(d._id)) || 0;
      return formatted;
    });

    res.status(200).json({
      success: true,
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        countries,
        regions,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublicDestinationBySlug(req, res, next) {
  try {
    const cleanSlug = String(req.params.slug || '').trim().toLowerCase();
    if (!cleanSlug) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Destination not found.' },
      });
    }

    const dest = await Destination.findOne({
      slug: cleanSlug,
      status: 'published',
      isDeleted: false,
    }).select('-isDeleted -deletedAt -deletedOriginalSlug -createdBy -updatedBy');

    if (!dest) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Destination not found.' },
      });
    }

    const formatted = formatDestinationMedia(req, dest, { resolvePublic: true });
    formatted.content = sanitizeRichHtml(formatted.content || '');

    // Related published packages whose primaryDestination is ALSO published & non-deleted
    const publishedDestIds = await Destination.find({ status: 'published', isDeleted: false })
      .select('_id')
      .lean();
    const validPrimaryIds = publishedDestIds.map((d) => d._id);

    const relatedPackagesRaw = await TravelPackage.find({
      status: 'published',
      isDeleted: false,
      primaryDestination: { $in: validPrimaryIds },
      $or: [{ primaryDestination: dest._id }, { additionalDestinations: dest._id }],
    })
      .populate({
        path: 'primaryDestination',
        match: { status: 'published', isDeleted: false },
        select: 'title slug country region',
      })
      .select(
        'title slug category tripStyle shortDescription featuredImage durationDays durationNights startingPrice currency priceUnit difficulty groupSize isFeatured order primaryDestination'
      )
      .sort({ isFeatured: -1, order: 1, publishedAt: -1 })
      .limit(12)
      .lean();

    const relatedPackages = relatedPackagesRaw
      .filter((pkg) => Boolean(pkg.primaryDestination))
      .map((pkg) => ({
        ...pkg,
        featuredImage: pkg.featuredImage ? getFullMediaUrl(req, pkg.featuredImage) : '',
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
