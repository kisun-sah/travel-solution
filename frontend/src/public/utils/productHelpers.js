/**
 * Pure helper functions for dynamic public product normalization, security checks,
 * conditional section visibility, and SEO metadata mapping.
 */

export function isSafeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getSafeHref(rawUrl) {
  return isSafeHttpUrl(rawUrl) ? String(rawUrl).trim() : '';
}

export function getProductCardBadges(product, max = 4) {
  if (!product || typeof product !== 'object') return [];
  const tech = product.technicalDetails || {};
  const candidates = [
    ...(Array.isArray(tech.techStack) ? tech.techStack : []),
    ...(Array.isArray(tech.frontendTech) ? tech.frontendTech : []),
    ...(Array.isArray(tech.backendTech) ? tech.backendTech : []),
    ...(Array.isArray(tech.frameworks) ? tech.frameworks : []),
    ...(Array.isArray(tech.database) ? tech.database : []),
  ];

  const unique = [];
  const seen = new Set();
  for (const rawItem of candidates) {
    const label = String(rawItem || '').trim();
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(label);
    if (unique.length >= max) break;
  }
  return unique;
}

export function getGroupedTechStack(technicalDetails = {}) {
  const tech = technicalDetails && typeof technicalDetails === 'object' ? technicalDetails : {};
  const groups = [
    { key: 'techStack', label: 'Core Technologies', items: tech.techStack },
    { key: 'frontendTech', label: 'Frontend', items: tech.frontendTech },
    { key: 'backendTech', label: 'Backend', items: tech.backendTech },
    { key: 'database', label: 'Database', items: tech.database },
    { key: 'frameworks', label: 'Frameworks', items: tech.frameworks },
    { key: 'thirdPartyIntegrations', label: 'APIs & Integrations', items: tech.thirdPartyIntegrations },
    { key: 'supportedPlatforms', label: 'Supported Platforms', items: tech.supportedPlatforms },
  ];

  return groups
    .map((group) => {
      const cleanItems = Array.isArray(group.items)
        ? Array.from(new Set(group.items.map((x) => String(x || '').trim()).filter(Boolean)))
        : [];
      return {
        key: group.key,
        label: group.label,
        items: cleanItems,
      };
    })
    .filter((group) => group.items.length > 0);
}

export function getProductTechnicalSpecs(technicalDetails = {}) {
  const tech = technicalDetails && typeof technicalDetails === 'object' ? technicalDetails : {};
  const specs = [];

  if (tech.productType) specs.push({ label: 'Product Type', value: tech.productType });
  if (tech.productVersion) specs.push({ label: 'Version', value: tech.productVersion });
  if (tech.pricingModel) {
    const pricePart =
      Number(tech.price) > 0
        ? ` (${tech.currency ? `${tech.currency} ` : ''}${tech.price})`
        : '';
    specs.push({ label: 'Pricing Model', value: `${tech.pricingModel}${pricePart}` });
  }
  if (tech.licenseType) specs.push({ label: 'License', value: tech.licenseType });
  if (tech.productAvailability) specs.push({ label: 'Availability', value: tech.productAvailability });
  if (tech.hostingProvider) specs.push({ label: 'Hosting', value: tech.hostingProvider });
  if (tech.developmentDuration) specs.push({ label: 'Build Duration', value: tech.developmentDuration });

  return specs;
}

export function getProductProjectActions(product) {
  if (!product || typeof product !== 'object') return [];
  const links = product.projectLinks || {};
  const tech = product.technicalDetails || {};

  const candidates = [
    { key: 'liveUrl', label: 'Live Website', url: links.liveUrl, variant: 'primary' },
    { key: 'demoUrl', label: 'Try Demo', url: links.demoUrl, variant: 'secondary' },
    { key: 'githubUrl', label: 'GitHub Repository', url: links.githubUrl, variant: 'outline' },
    { key: 'adminDemoUrl', label: 'Admin Demo', url: links.adminDemoUrl, variant: 'subtle' },
    { key: 'documentationUrl', label: 'Documentation', url: links.documentationUrl, variant: 'subtle' },
    { key: 'videoUrl', label: 'Watch Video', url: links.videoUrl, variant: 'subtle' },
    { key: 'clientWebsiteUrl', label: 'Client Website', url: links.clientWebsiteUrl, variant: 'subtle' },
    { key: 'purchaseUrl', label: 'Get Product', url: tech.purchaseUrl, variant: 'subtle' },
    { key: 'downloadUrl', label: 'Download', url: tech.downloadUrl, variant: 'subtle' },
  ];

  return candidates
    .map((item) => ({
      ...item,
      href: getSafeHref(item.url),
    }))
    .filter((item) => Boolean(item.href));
}

export function computeReviewStats(reviews = [], ratingSummary = null) {
  const validReviews = Array.isArray(reviews)
    ? reviews.filter((r) => r && (r.reviewerName || r.reviewDescription || r.reviewTitle))
    : [];

  if (validReviews.length > 0) {
    const ratings = validReviews
      .map((r) => Number(r.rating))
      .filter((val) => Number.isFinite(val) && val >= 1 && val <= 5);
    const count = ratings.length || validReviews.length;
    const avg = ratings.length
      ? Number((ratings.reduce((sum, v) => sum + v, 0) / ratings.length).toFixed(1))
      : 5;
    return { average: avg, count };
  }

  if (ratingSummary && Number(ratingSummary.count) > 0 && Number(ratingSummary.average) > 0) {
    return {
      average: Number(Number(ratingSummary.average).toFixed(1)),
      count: Number(ratingSummary.count),
    };
  }

  return null;
}

export function getActiveProductFaqs(faqs = []) {
  if (!Array.isArray(faqs)) return [];
  return faqs.filter((f) => f && f.isActive !== false && f.question && f.answer);
}

export function getAvailableProductSections(product) {
  if (!product || typeof product !== 'object') return [];

  const sections = [];
  if (product.fullDescription && product.fullDescription.trim()) {
    sections.push({ id: 'overview', label: 'Overview' });
  }
  if (Array.isArray(product.features) && product.features.some((f) => f && f.title)) {
    sections.push({ id: 'features', label: 'Features' });
  }
  if (Array.isArray(product.gallery) && product.gallery.some((g) => g && g.url)) {
    sections.push({ id: 'gallery', label: 'Gallery' });
  }
  if (
    getGroupedTechStack(product.technicalDetails).length > 0 ||
    getProductTechnicalSpecs(product.technicalDetails).length > 0
  ) {
    sections.push({ id: 'technical', label: 'Technical Details' });
  }
  if (computeReviewStats(product.reviews, null)) {
    sections.push({ id: 'reviews', label: 'Reviews' });
  }
  if (getActiveProductFaqs(product.faqs).length > 0) {
    sections.push({ id: 'faq', label: 'FAQ' });
  }

  return sections;
}

export function sanitizeRichProductHtml(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  return rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');
}

export function buildProductSeoProps(product, settings, origin = '') {
  if (!product || typeof product !== 'object') {
    return {
      title: 'Digital Products',
      description: settings?.seoDefaults?.metaDescription || '',
      seoData: {},
    };
  }

  const seo = product.seo || {};
  const robotsIndex = seo.robotsIndex === false ? 'noindex' : 'index';
  const robotsFollow = seo.robotsFollow === false ? 'nofollow' : 'follow';
  const cleanOrigin = String(origin || '').replace(/\/+$/, '');
  const fallbackCanonical = cleanOrigin ? `${cleanOrigin}/products/${product.slug}` : '';

  const resolvedTitle = seo.metaTitle || `${product.title} — Digital Product Showcase`;
  const resolvedDescription = seo.metaDescription || product.shortDescription || '';
  const resolvedOgImage = seo.ogImage || seo.socialImage || product.featuredImage || '';

  return {
    title: resolvedTitle,
    description: resolvedDescription,
    image: resolvedOgImage,
    canonicalUrl: seo.canonicalUrl || fallbackCanonical,
    type: 'product',
    seoData: {
      title: seo.metaTitle || seo.ogTitle || '',
      metaDescription: seo.metaDescription || seo.ogDescription || '',
      canonicalUrl: seo.canonicalUrl || fallbackCanonical,
      robots: `${robotsIndex}, ${robotsFollow}`,
      ogImage: resolvedOgImage,
    },
  };
}

export function buildProductSchemaJsonLd(product, settings, resolvedImage = '', canonicalUrl = '') {
  if (!product || typeof product !== 'object') return null;

  const tech = product.technicalDetails || {};
  const reviewStats = computeReviewStats(product.reviews, product.ratingSummary);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: product.title,
    description: product.shortDescription || '',
    applicationCategory: product.category || 'BusinessApplication',
    operatingSystem:
      Array.isArray(tech.supportedPlatforms) && tech.supportedPlatforms.length > 0
        ? tech.supportedPlatforms.join(', ')
        : 'Web',
    url: canonicalUrl || undefined,
    image: resolvedImage || undefined,
    brand: {
      '@type': 'Organization',
      name: settings?.siteName || 'KBR Digital',
    },
  };

  if (Number(tech.price) > 0) {
    schema.offers = {
      '@type': 'Offer',
      price: Number(tech.price),
      priceCurrency: tech.currency || 'USD',
      availability: 'https://schema.org/InStock',
    };
  }

  if (reviewStats && reviewStats.count > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: reviewStats.average,
      reviewCount: reviewStats.count,
      bestRating: 5,
      worstRating: 1,
    };
  }

  return schema;
}
