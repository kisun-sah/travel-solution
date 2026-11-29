import { PortfolioItem } from '../models/PortfolioItem.js';
import { PortfolioCategory } from '../models/PortfolioCategory.js';
import { Technology } from '../models/Technology.js';
import { recordAudit } from '../services/auditService.js';
import { getFullMediaUrl } from './mediaController.js';
import { sanitizeRichHtml } from '../utils/htmlSanitizer.js';

// Helper to generate a clean URL-friendly slug
function generateSlug(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Initial defaults to auto-seed if empty
const DEFAULT_CATEGORIES = [
  { name: 'Website Development', slug: 'website-development', icon: 'Code2', order: 1 },
  { name: 'E-commerce Solutions', slug: 'ecommerce-solutions', parentCategory: 'Website Development', icon: 'ShoppingBag', order: 2 },
  { name: 'AI & Automation Tools', slug: 'ai-automation-tools', icon: 'Cpu', order: 3 },
  { name: 'Custom ERP & CRM', slug: 'custom-erp-crm', icon: 'Layers', order: 4 },
  { name: 'Mobile Applications', slug: 'mobile-applications', icon: 'Smartphone', order: 5 },
  { name: 'Cloud & Infrastructure', slug: 'cloud-infrastructure', icon: 'Server', order: 6 },
];

const DEFAULT_TECHNOLOGIES = [
  { name: 'React.js', slug: 'react-js', category: 'Frontend', icon: 'Code2', order: 1 },
  { name: 'Next.js', slug: 'next-js', category: 'Frontend', icon: 'Code2', order: 2 },
  { name: 'Tailwind CSS', slug: 'tailwind-css', category: 'Frontend', icon: 'Sparkles', order: 3 },
  { name: 'TypeScript', slug: 'typescript', category: 'Languages', icon: 'Code2', order: 4 },
  { name: 'Node.js', slug: 'node-js', category: 'Backend', icon: 'Server', order: 5 },
  { name: 'Express.js', slug: 'express-js', category: 'Backend', icon: 'Server', order: 6 },
  { name: 'Python', slug: 'python', category: 'Backend', icon: 'Terminal', order: 7 },
  { name: 'MongoDB', slug: 'mongodb', category: 'Database', icon: 'Database', order: 8 },
  { name: 'PostgreSQL', slug: 'postgresql', category: 'Database', icon: 'Database', order: 9 },
  { name: 'OpenAI API', slug: 'openai-api', category: 'AI & ML', icon: 'Cpu', order: 10 },
  { name: 'Docker', slug: 'docker', category: 'DevOps & Cloud', icon: 'Layers', order: 11 },
  { name: 'AWS Cloud', slug: 'aws-cloud', category: 'DevOps & Cloud', icon: 'Server', order: 12 },
];

// Formats portfolio items with fully qualified media URLs
function formatPortfolioItem(req, item) {
  if (!item) return null;
  const doc = item.toObject ? item.toObject() : { ...item };

  if (doc.featuredImage) {
    doc.featuredImage = getFullMediaUrl(req, doc.featuredImage);
  }

  if (Array.isArray(doc.gallery)) {
    doc.gallery = doc.gallery.map((g) => ({
      ...g,
      url: getFullMediaUrl(req, g.url),
    }));
  }

  if (Array.isArray(doc.reviews)) {
    doc.reviews = doc.reviews.map((r) => ({
      ...r,
      reviewerPhoto: r.reviewerPhoto ? getFullMediaUrl(req, r.reviewerPhoto) : '',
    }));
  }

  if (doc.seo?.ogImage) {
    doc.seo.ogImage = getFullMediaUrl(req, doc.seo.ogImage);
  }

  return doc;
}

// ---------------------------------------------------------------------------
// 1. DASHBOARD OVERVIEW & STATISTICS
// ---------------------------------------------------------------------------
export async function getDashboardStats(req, res, next) {
  try {
    const [
      totalProjects,
      totalProducts,
      liveItems,
      completedItems,
      inDevelopmentItems,
      draftItems,
      featuredItems,
      categoryDistribution,
      recentItems,
    ] = await Promise.all([
      PortfolioItem.countDocuments({ itemType: 'project' }),
      PortfolioItem.countDocuments({ itemType: 'product' }),
      PortfolioItem.countDocuments({ status: 'live' }),
      PortfolioItem.countDocuments({ status: 'completed' }),
      PortfolioItem.countDocuments({ status: 'in-development' }),
      PortfolioItem.countDocuments({ status: 'draft' }),
      PortfolioItem.countDocuments({ isFeatured: true }),
      PortfolioItem.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 }, itemTypes: { $addToSet: '$itemType' } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      PortfolioItem.find().sort({ updatedAt: -1 }).limit(5),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalProjects,
        totalProducts,
        totalItems: totalProjects + totalProducts,
        liveItems,
        completedItems,
        inDevelopmentItems,
        draftItems,
        featuredItems,
        categoryDistribution: categoryDistribution.map((c) => ({
          category: c._id || 'Uncategorized',
          count: c.count,
          itemTypes: c.itemTypes,
        })),
        recentItems: recentItems.map((item) => formatPortfolioItem(req, item)),
      },
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// 2. ALL PROJECTS & PRODUCTS LIST (PAGINATED & FILTERED)
// ---------------------------------------------------------------------------
export async function listItems(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const filter = {};

    // Filter by itemType (project / product)
    if (req.query.type && req.query.type !== 'all') {
      filter.itemType = req.query.type;
    }

    // Filter by Category
    if (req.query.category && req.query.category !== 'all') {
      filter.category = req.query.category;
    }

    // Filter by Status
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }

    // Filter by Featured
    if (req.query.featured === 'true') {
      filter.isFeatured = true;
    } else if (req.query.featured === 'false') {
      filter.isFeatured = false;
    }

    // Filter by Technology
    if (req.query.technology && req.query.technology !== 'all') {
      filter.$or = [
        { 'technicalDetails.techStack': req.query.technology },
        { 'technicalDetails.frontendTech': req.query.technology },
        { 'technicalDetails.backendTech': req.query.technology },
        { 'technicalDetails.database': req.query.technology },
      ];
    }

    // Search query
    if (req.query.search) {
      const searchRegex = { $regex: req.query.search.trim(), $options: 'i' };
      const searchConditions = [
        { title: searchRegex },
        { slug: searchRegex },
        { shortDescription: searchRegex },
        { 'technicalDetails.clientName': searchRegex },
        { 'technicalDetails.productType': searchRegex },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
        delete filter.$or;
      } else {
        filter.$or = searchConditions;
      }
    }

    // Sorting
    let sort = { order: 1, updatedAt: -1 };
    if (req.query.sortBy) {
      const sortField = req.query.sortBy;
      const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
      sort = { [sortField]: sortOrder };
    }

    const [total, items] = await Promise.all([
      PortfolioItem.countDocuments(filter),
      PortfolioItem.find(filter).sort(sort).skip(skip).limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: items.map((item) => formatPortfolioItem(req, item)),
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

// ---------------------------------------------------------------------------
// 3. GET SINGLE PROJECT / PRODUCT
// ---------------------------------------------------------------------------
export async function getItemById(req, res, next) {
  try {
    const { id } = req.params;
    const item = await PortfolioItem.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project or Product record not found.' },
      });
    }

    res.status(200).json({
      success: true,
      data: formatPortfolioItem(req, item),
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// 4. CREATE PROJECT / PRODUCT
// ---------------------------------------------------------------------------
export async function createItem(req, res, next) {
  try {
    const payload = { ...req.body };

    if (!payload.title || !payload.title.trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Title is required.' },
      });
    }

    // Generate or clean slug
    let baseSlug = generateSlug(payload.slug || payload.title);
    if (!baseSlug) baseSlug = `item-${Date.now()}`;

    if (payload.fullDescription !== undefined) {
      payload.fullDescription = sanitizeRichHtml(payload.fullDescription);
    }

    // Ensure unique slug
    let uniqueSlug = baseSlug;
    let counter = 1;
    while (await PortfolioItem.findOne({ slug: uniqueSlug })) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter++;
    }
    payload.slug = uniqueSlug;

    // Set authors
    payload.createdBy = req.user?._id;
    payload.updatedBy = req.user?._id;

    const newItem = await PortfolioItem.create(payload);

    await recordAudit(req, {
      action: 'portfolio.create',
      resourceType: 'PortfolioItem',
      resourceId: newItem._id,
      details: { title: newItem.title, itemType: newItem.itemType, slug: newItem.slug },
    });

    res.status(201).json({
      success: true,
      data: formatPortfolioItem(req, newItem),
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// 5. UPDATE PROJECT / PRODUCT
// ---------------------------------------------------------------------------
export async function updateItem(req, res, next) {
  try {
    const { id } = req.params;
    const item = await PortfolioItem.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project or Product record not found.' },
      });
    }

    const payload = { ...req.body };

    // Check slug collision if slug is being updated
    if (payload.slug && payload.slug !== item.slug) {
      const cleanSlug = generateSlug(payload.slug);
      const existing = await PortfolioItem.findOne({ slug: cleanSlug, _id: { $ne: id } });
      if (existing) {
        return res.status(400).json({
          success: false,
          error: { code: 'SLUG_COLLISION', message: `Slug '${cleanSlug}' is already in use.` },
        });
      }
      payload.slug = cleanSlug;
    }

    payload.updatedBy = req.user?._id;
    if (payload.fullDescription !== undefined) {
      payload.fullDescription = sanitizeRichHtml(payload.fullDescription);
    }

    Object.assign(item, payload);
    await item.save();

    await recordAudit(req, {
      action: 'portfolio.update',
      resourceType: 'PortfolioItem',
      resourceId: item._id,
      details: { title: item.title, itemType: item.itemType, status: item.status },
    });

    res.status(200).json({
      success: true,
      data: formatPortfolioItem(req, item),
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// 6. DELETE PROJECT / PRODUCT
// ---------------------------------------------------------------------------
export async function deleteItem(req, res, next) {
  try {
    const { id } = req.params;
    const item = await PortfolioItem.findById(id);

    if (!item) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Project or Product record not found.' },
      });
    }

    await PortfolioItem.findByIdAndDelete(id);

    await recordAudit(req, {
      action: 'portfolio.delete',
      resourceType: 'PortfolioItem',
      resourceId: id,
      details: { title: item.title, itemType: item.itemType },
    });

    res.status(200).json({
      success: true,
      data: { message: `"${item.title}" successfully deleted.` },
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// 7. DUPLICATE PROJECT / PRODUCT
// ---------------------------------------------------------------------------
export async function duplicateItem(req, res, next) {
  try {
    const { id } = req.params;
    const source = await PortfolioItem.findById(id);

    if (!source) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Source item not found for duplication.' },
      });
    }

    const doc = source.toObject();
    delete doc._id;
    delete doc.createdAt;
    delete doc.updatedAt;

    doc.title = `${doc.title} (Copy)`;
    let baseSlug = `${doc.slug}-copy`;
    let uniqueSlug = baseSlug;
    let counter = 1;
    while (await PortfolioItem.findOne({ slug: uniqueSlug })) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter++;
    }
    doc.slug = uniqueSlug;
    doc.status = 'draft';
    doc.isFeatured = false;
    doc.createdBy = req.user?._id;
    doc.updatedBy = req.user?._id;

    const duplicated = await PortfolioItem.create(doc);

    await recordAudit(req, {
      action: 'portfolio.duplicate',
      resourceType: 'PortfolioItem',
      resourceId: duplicated._id,
      details: { originalId: id, newTitle: duplicated.title },
    });

    res.status(201).json({
      success: true,
      data: formatPortfolioItem(req, duplicated),
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// 8. BULK STATUS / DELETE ACTIONS
// ---------------------------------------------------------------------------
export async function bulkUpdate(req, res, next) {
  try {
    const { ids, action, status } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'No item IDs provided for bulk action.' },
      });
    }

    if (action === 'delete') {
      const result = await PortfolioItem.deleteMany({ _id: { $in: ids } });
      await recordAudit(req, {
        action: 'portfolio.bulk_delete',
        resourceType: 'PortfolioItem',
        details: { count: result.deletedCount, ids },
      });
      return res.status(200).json({
        success: true,
        data: { message: `Successfully deleted ${result.deletedCount} items.` },
      });
    }

    if (action === 'status') {
      const validStatuses = ['draft', 'published', 'archived', 'in-development', 'live', 'completed'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_STATUS', message: `Status '${status}' is not valid.` },
        });
      }

      const result = await PortfolioItem.updateMany(
        { _id: { $in: ids } },
        { $set: { status, updatedBy: req.user?._id } }
      );

      await recordAudit(req, {
        action: 'portfolio.bulk_status',
        resourceType: 'PortfolioItem',
        details: { count: result.modifiedCount, newStatus: status, ids },
      });

      return res.status(200).json({
        success: true,
        data: { message: `Successfully updated ${result.modifiedCount} items to '${status}'.` },
      });
    }

    res.status(400).json({
      success: false,
      error: { code: 'INVALID_ACTION', message: 'Action must be "status" or "delete".' },
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// 9. CATEGORIES MANAGEMENT (WITH ITEM COUNT AGGREGATION)
// ---------------------------------------------------------------------------
export async function listCategories(req, res, next) {
  try {
    // Auto-seed default categories if collection is completely empty
    const count = await PortfolioCategory.countDocuments();
    if (count === 0) {
      await PortfolioCategory.insertMany(DEFAULT_CATEGORIES);
    }

    const categories = await PortfolioCategory.find().sort({ order: 1, name: 1 });

    // Count items referencing each category
    const categoryCounts = await PortfolioItem.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = {};
    categoryCounts.forEach((c) => {
      if (c._id) countMap[c._id.toLowerCase()] = c.count;
    });

    const enriched = categories.map((cat) => {
      const doc = cat.toObject();
      doc.itemCount = countMap[cat.name.toLowerCase()] || countMap[cat.slug.toLowerCase()] || 0;
      return doc;
    });

    res.status(200).json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { name, slug, description, icon, parentCategory, status, order } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Category name is required.' },
      });
    }

    let finalSlug = generateSlug(slug || name);
    const existing = await PortfolioCategory.findOne({ slug: finalSlug });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: { code: 'SLUG_EXISTS', message: `Category slug '${finalSlug}' already exists.` },
      });
    }

    const category = await PortfolioCategory.create({
      name: name.trim(),
      slug: finalSlug,
      description: description || '',
      icon: icon || 'Folder',
      parentCategory: parentCategory || '',
      status: status || 'active',
      order: Number(order) || 0,
    });

    await recordAudit(req, {
      action: 'portfolio.category_create',
      resourceType: 'PortfolioCategory',
      resourceId: category._id,
      details: { name: category.name, slug: category.slug },
    });

    res.status(201).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const category = await PortfolioCategory.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Category not found.' },
      });
    }

    const { name, slug, description, icon, parentCategory, status, order } = req.body;

    if (slug && slug !== category.slug) {
      const cleanSlug = generateSlug(slug);
      const existing = await PortfolioCategory.findOne({ slug: cleanSlug, _id: { $ne: id } });
      if (existing) {
        return res.status(400).json({
          success: false,
          error: { code: 'SLUG_EXISTS', message: `Slug '${cleanSlug}' is already in use.` },
        });
      }
      category.slug = cleanSlug;
    }

    if (name !== undefined) category.name = name.trim();
    if (description !== undefined) category.description = description;
    if (icon !== undefined) category.icon = icon;
    if (parentCategory !== undefined) category.parentCategory = parentCategory;
    if (status !== undefined) category.status = status;
    if (order !== undefined) category.order = Number(order) || 0;

    await category.save();

    await recordAudit(req, {
      action: 'portfolio.category_update',
      resourceType: 'PortfolioCategory',
      resourceId: category._id,
      details: { name: category.name },
    });

    res.status(200).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    const category = await PortfolioCategory.findById(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Category not found.' },
      });
    }

    // Safety check: verify no items reference this category
    const referencedCount = await PortfolioItem.countDocuments({
      $or: [{ category: category.name }, { category: category.slug }],
    });

    if (referencedCount > 0 && req.query.force !== 'true') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'CATEGORY_IN_USE',
          message: `Cannot delete "${category.name}". It is referenced by ${referencedCount} project(s)/product(s). Please reassign them first or append ?force=true.`,
        },
      });
    }

    await PortfolioCategory.findByIdAndDelete(id);

    await recordAudit(req, {
      action: 'portfolio.category_delete',
      resourceType: 'PortfolioCategory',
      resourceId: id,
      details: { name: category.name },
    });

    res.status(200).json({
      success: true,
      data: { message: `Category "${category.name}" deleted.` },
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// 10. TECHNOLOGIES MANAGEMENT
// ---------------------------------------------------------------------------
export async function listTechnologies(req, res, next) {
  try {
    // Auto-seed default technologies if collection is empty
    const count = await Technology.countDocuments();
    if (count === 0) {
      await Technology.insertMany(DEFAULT_TECHNOLOGIES);
    }

    const technologies = await Technology.find().sort({ order: 1, name: 1 });

    res.status(200).json({
      success: true,
      data: technologies,
    });
  } catch (error) {
    next(error);
  }
}

export async function createTechnology(req, res, next) {
  try {
    const { name, slug, icon, category, description, status, order } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Technology name is required.' },
      });
    }

    let finalSlug = generateSlug(slug || name);
    const existing = await Technology.findOne({ slug: finalSlug });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: { code: 'SLUG_EXISTS', message: `Technology slug '${finalSlug}' already exists.` },
      });
    }

    const tech = await Technology.create({
      name: name.trim(),
      slug: finalSlug,
      icon: icon || 'Code2',
      category: category || 'Full-Stack',
      description: description || '',
      status: status || 'active',
      order: Number(order) || 0,
    });

    await recordAudit(req, {
      action: 'portfolio.technology_create',
      resourceType: 'Technology',
      resourceId: tech._id,
      details: { name: tech.name, slug: tech.slug },
    });

    res.status(201).json({ success: true, data: tech });
  } catch (error) {
    next(error);
  }
}

export async function updateTechnology(req, res, next) {
  try {
    const { id } = req.params;
    const tech = await Technology.findById(id);

    if (!tech) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Technology not found.' },
      });
    }

    const { name, slug, icon, category, description, status, order } = req.body;

    if (slug && slug !== tech.slug) {
      const cleanSlug = generateSlug(slug);
      const existing = await Technology.findOne({ slug: cleanSlug, _id: { $ne: id } });
      if (existing) {
        return res.status(400).json({
          success: false,
          error: { code: 'SLUG_EXISTS', message: `Slug '${cleanSlug}' already in use.` },
        });
      }
      tech.slug = cleanSlug;
    }

    if (name !== undefined) tech.name = name.trim();
    if (icon !== undefined) tech.icon = icon;
    if (category !== undefined) tech.category = category;
    if (description !== undefined) tech.description = description;
    if (status !== undefined) tech.status = status;
    if (order !== undefined) tech.order = Number(order) || 0;

    await tech.save();

    await recordAudit(req, {
      action: 'portfolio.technology_update',
      resourceType: 'Technology',
      resourceId: tech._id,
      details: { name: tech.name },
    });

    res.status(200).json({ success: true, data: tech });
  } catch (error) {
    next(error);
  }
}

export async function deleteTechnology(req, res, next) {
  try {
    const { id } = req.params;
    const tech = await Technology.findById(id);

    if (!tech) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Technology not found.' },
      });
    }

    await Technology.findByIdAndDelete(id);

    await recordAudit(req, {
      action: 'portfolio.technology_delete',
      resourceType: 'Technology',
      resourceId: id,
      details: { name: tech.name },
    });

    res.status(200).json({
      success: true,
      data: { message: `Technology "${tech.name}" deleted.` },
    });
  } catch (error) {
    next(error);
  }
}

// ---------------------------------------------------------------------------
// 11. PUBLIC PRODUCTS READ-ONLY ENDPOINTS (PUBLISHED & PUBLIC ONLY)
// ---------------------------------------------------------------------------
const PUBLIC_PRODUCT_STATUSES = ['published', 'live', 'completed'];

function escapeSearchRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildPublicProductFilter() {
  return {
    itemType: 'product',
    status: { $in: PUBLIC_PRODUCT_STATUSES },
    $or: [{ internalVisibility: 'public' }, { internalVisibility: { $exists: false } }],
  };
}

function resolvePublicMediaUrl(req, rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Normalize stale localhost dev upload prefixes saved via local Admin CMS
  const localUploadMatch = trimmed.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/uploads\/.+)$/i);
  if (localUploadMatch) {
    return getFullMediaUrl(req, localUploadMatch[1]);
  }

  return getFullMediaUrl(req, trimmed);
}

function computeProductRatingSummary(reviews = []) {
  const validRatings = Array.isArray(reviews)
    ? reviews
        .map((r) => Number(r?.rating))
        .filter((val) => Number.isFinite(val) && val >= 1 && val <= 5)
    : [];

  if (validRatings.length === 0) {
    return { average: 0, count: 0 };
  }

  const sum = validRatings.reduce((acc, val) => acc + val, 0);
  return {
    average: Number((sum / validRatings.length).toFixed(1)),
    count: validRatings.length,
  };
}

function formatPublicProduct(req, item, { includeDetailSections = true } = {}) {
  if (!item) return null;
  const doc = item.toObject ? item.toObject() : { ...item };

  const sortedReviews = Array.isArray(doc.reviews)
    ? [...doc.reviews]
        .sort((a, b) => {
          if (Boolean(b?.isFeatured) !== Boolean(a?.isFeatured)) {
            return b?.isFeatured ? 1 : -1;
          }
          return (Number(a?.order) || 0) - (Number(b?.order) || 0);
        })
        .map((r) => ({
          ...r,
          reviewerPhoto: r.reviewerPhoto ? resolvePublicMediaUrl(req, r.reviewerPhoto) : '',
        }))
    : [];

  const ratingSummary = computeProductRatingSummary(sortedReviews);

  const publicDoc = {
    _id: doc._id,
    itemType: doc.itemType,
    title: doc.title,
    slug: doc.slug,
    category: doc.category || '',
    subcategory: doc.subcategory || '',
    shortDescription: doc.shortDescription || '',
    featuredImage: resolvePublicMediaUrl(req, doc.featuredImage),
    status: doc.status,
    isFeatured: Boolean(doc.isFeatured),
    order: Number(doc.order) || 0,
    publishedAt: doc.publishedAt || doc.createdAt,
    projectLinks: {
      liveUrl: doc.projectLinks?.liveUrl || '',
      githubUrl: doc.projectLinks?.githubUrl || '',
      demoUrl: doc.projectLinks?.demoUrl || '',
      adminDemoUrl: doc.projectLinks?.adminDemoUrl || '',
      documentationUrl: doc.projectLinks?.documentationUrl || '',
      videoUrl: doc.projectLinks?.videoUrl || '',
      clientWebsiteUrl: doc.projectLinks?.clientWebsiteUrl || '',
    },
    technicalDetails: {
      techStack: Array.isArray(doc.technicalDetails?.techStack) ? doc.technicalDetails.techStack.filter(Boolean) : [],
      frontendTech: Array.isArray(doc.technicalDetails?.frontendTech) ? doc.technicalDetails.frontendTech.filter(Boolean) : [],
      backendTech: Array.isArray(doc.technicalDetails?.backendTech) ? doc.technicalDetails.backendTech.filter(Boolean) : [],
      database: Array.isArray(doc.technicalDetails?.database) ? doc.technicalDetails.database.filter(Boolean) : [],
      frameworks: Array.isArray(doc.technicalDetails?.frameworks) ? doc.technicalDetails.frameworks.filter(Boolean) : [],
      thirdPartyIntegrations: Array.isArray(doc.technicalDetails?.thirdPartyIntegrations)
        ? doc.technicalDetails.thirdPartyIntegrations.filter(Boolean)
        : [],
      hostingProvider: doc.technicalDetails?.hostingProvider || '',
      domainName: doc.technicalDetails?.domainName || '',
      developmentDuration: doc.technicalDetails?.developmentDuration || '',
      developmentStatus: doc.technicalDetails?.developmentStatus || '',
      productType: doc.technicalDetails?.productType || '',
      productVersion: doc.technicalDetails?.productVersion || '',
      supportedPlatforms: Array.isArray(doc.technicalDetails?.supportedPlatforms)
        ? doc.technicalDetails.supportedPlatforms.filter(Boolean)
        : [],
      pricingModel: doc.technicalDetails?.pricingModel || '',
      price: Number(doc.technicalDetails?.price) || 0,
      currency: doc.technicalDetails?.currency || 'USD',
      licenseType: doc.technicalDetails?.licenseType || '',
      productAvailability: doc.technicalDetails?.productAvailability || '',
      releaseDate: doc.technicalDetails?.releaseDate || null,
      downloadUrl: doc.technicalDetails?.downloadUrl || '',
      purchaseUrl: doc.technicalDetails?.purchaseUrl || '',
    },
    ratingSummary,
    seo: {
      metaTitle: doc.seo?.metaTitle || '',
      metaDescription: doc.seo?.metaDescription || '',
      focusKeywords: Array.isArray(doc.seo?.focusKeywords) ? doc.seo.focusKeywords.filter(Boolean) : [],
      canonicalUrl: doc.seo?.canonicalUrl || '',
      robotsIndex: doc.seo?.robotsIndex !== false,
      robotsFollow: doc.seo?.robotsFollow !== false,
      ogTitle: doc.seo?.ogTitle || '',
      ogDescription: doc.seo?.ogDescription || '',
      ogImage: resolvePublicMediaUrl(req, doc.seo?.ogImage || ''),
      socialImage: resolvePublicMediaUrl(req, doc.seo?.socialImage || ''),
    },
  };

  if (includeDetailSections) {
    publicDoc.fullDescription = doc.fullDescription ? sanitizeRichHtml(doc.fullDescription) : '';
    publicDoc.gallery = Array.isArray(doc.gallery)
      ? [...doc.gallery]
          .filter((g) => g && g.url)
          .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0))
          .map((g) => ({
            _id: g._id,
            url: resolvePublicMediaUrl(req, g.url),
            caption: g.caption || '',
            altText: g.altText || '',
            isPrimary: Boolean(g.isPrimary),
            order: Number(g.order) || 0,
          }))
      : [];
    publicDoc.features = Array.isArray(doc.features)
      ? [...doc.features]
          .filter((f) => f && f.title)
          .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0))
      : [];
    publicDoc.reviews = sortedReviews;
    publicDoc.faqs = Array.isArray(doc.faqs)
      ? [...doc.faqs]
          .filter((f) => f && f.isActive !== false && f.question && f.answer)
          .sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0))
      : [];
  }

  return publicDoc;
}

export async function getPublicProducts(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const baseFilter = buildPublicProductFilter();
    const filter = { ...baseFilter };

    const conditions = [];

    if (req.query.category && req.query.category !== 'all' && req.query.category !== 'All') {
      const escapedCat = escapeSearchRegex(req.query.category.trim());
      conditions.push({ category: { $regex: `^${escapedCat}$`, $options: 'i' } });
    }

    if (req.query.featured === 'true') {
      conditions.push({ isFeatured: true });
    }

    if (req.query.search && req.query.search.trim()) {
      const searchRegex = { $regex: escapeSearchRegex(req.query.search.trim()), $options: 'i' };
      conditions.push({
        $or: [
          { title: searchRegex },
          { shortDescription: searchRegex },
          { category: searchRegex },
          { subcategory: searchRegex },
          { 'technicalDetails.productType': searchRegex },
          { 'technicalDetails.techStack': searchRegex },
          { 'technicalDetails.frontendTech': searchRegex },
          { 'technicalDetails.backendTech': searchRegex },
        ],
      });
    }

    if (conditions.length > 0) {
      filter.$and = conditions;
    }

    let sort = { isFeatured: -1, order: 1, publishedAt: -1 };
    if (req.query.sort === 'newest') {
      sort = { publishedAt: -1, createdAt: -1 };
    } else if (req.query.sort === 'title') {
      sort = { title: 1 };
    }

    const [total, items, distinctCategories] = await Promise.all([
      PortfolioItem.countDocuments(filter),
      PortfolioItem.find(filter)
        .select('-fullDescription -gallery -features -faqs -createdBy -updatedBy -internalVisibility')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      PortfolioItem.distinct('category', baseFilter),
    ]);

    const categories = Array.from(
      new Set(
        (distinctCategories || [])
          .filter(Boolean)
          .map((c) => c.trim())
      )
    ).sort((a, b) => a.localeCompare(b));

    res.status(200).json({
      success: true,
      data: items.map((item) => formatPublicProduct(req, item, { includeDetailSections: false })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        categories,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getPublicProductBySlug(req, res, next) {
  try {
    const cleanSlug = String(req.params.slug || '').trim().toLowerCase();
    if (!cleanSlug) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Product not found.' },
      });
    }

    const baseFilter = buildPublicProductFilter();
    const product = await PortfolioItem.findOne({ ...baseFilter, slug: cleanSlug });

    if (!product) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Product not found.' },
      });
    }

    // Fetch up to 3 related published products (prefer same category, fallback to other published products)
    const relatedCandidates = await PortfolioItem.find({
      ...baseFilter,
      _id: { $ne: product._id },
    })
      .select('-fullDescription -gallery -features -faqs -createdBy -updatedBy -internalVisibility')
      .sort({ isFeatured: -1, order: 1, publishedAt: -1 })
      .limit(12);

    const sameCategory = relatedCandidates.filter(
      (item) => item.category?.toLowerCase() === product.category?.toLowerCase()
    );
    const otherCategory = relatedCandidates.filter(
      (item) => item.category?.toLowerCase() !== product.category?.toLowerCase()
    );
    const relatedItems = [...sameCategory, ...otherCategory].slice(0, 3);

    res.status(200).json({
      success: true,
      data: formatPublicProduct(req, product, { includeDetailSections: true }),
      relatedProducts: relatedItems.map((item) =>
        formatPublicProduct(req, item, { includeDetailSections: false })
      ),
    });
  } catch (error) {
    next(error);
  }
}
