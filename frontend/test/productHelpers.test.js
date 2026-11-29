import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeHttpUrl,
  getProductCardBadges,
  getGroupedTechStack,
  getProductProjectActions,
  computeReviewStats,
  getActiveProductFaqs,
  getAvailableProductSections,
  buildProductSeoProps,
  sanitizeRichProductHtml,
} from '../src/public/utils/productHelpers.js';

test('isSafeHttpUrl allows valid web links and rejects javascript/data protocols', () => {
  assert.equal(isSafeHttpUrl('https://kbrdigital.onrender.com'), true);
  assert.equal(isSafeHttpUrl('http://localhost:5000'), true);
  assert.equal(isSafeHttpUrl('/products/ai-suite'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>'), false);
  assert.equal(isSafeHttpUrl(''), false);
});

test('getProductCardBadges deduplicates technologies and respects cap', () => {
  const badges = getProductCardBadges(
    {
      technicalDetails: {
        techStack: ['React.js', 'Tailwind CSS'],
        frontendTech: ['React.js', 'Next.js'],
        backendTech: ['Node.js', 'Express.js'],
      },
    },
    4
  );
  assert.deepEqual(badges, ['React.js', 'Tailwind CSS', 'Next.js', 'Node.js']);
});

test('getGroupedTechStack returns only non-empty technology categories', () => {
  const groups = getGroupedTechStack({
    techStack: ['React.js', 'Next.js'],
    frontendTech: [],
    backendTech: ['Node.js'],
    database: [],
    supportedPlatforms: ['Web', 'Cloud / SaaS'],
  });
  assert.equal(groups.length, 3);
  assert.equal(groups[0].key, 'techStack');
  assert.equal(groups[1].key, 'backendTech');
  assert.equal(groups[2].key, 'supportedPlatforms');
});

test('getProductProjectActions omits empty or unsafe URLs and preserves valid ones', () => {
  const actions = getProductProjectActions({
    projectLinks: {
      liveUrl: 'https://live.example.com',
      githubUrl: 'javascript:alert(1)',
      demoUrl: 'https://demo.example.com',
      documentationUrl: '',
    },
  });
  assert.equal(actions.length, 2);
  assert.deepEqual(
    actions.map((a) => a.key),
    ['liveUrl', 'demoUrl']
  );
});

test('computeReviewStats returns null when there are no real reviews', () => {
  assert.equal(computeReviewStats([], null), null);
  const real = computeReviewStats([
    { reviewerName: 'Jane', rating: 5, reviewDescription: 'Great' },
    { reviewerName: 'John', rating: 4, reviewDescription: 'Solid' },
  ]);
  assert.deepEqual(real, { average: 4.5, count: 2 });
});

test('getActiveProductFaqs filters out inactive FAQ items', () => {
  const faqs = getActiveProductFaqs([
    { question: 'Q1', answer: 'A1', isActive: true },
    { question: 'Q2', answer: 'A2', isActive: false },
    { question: 'Q3', answer: 'A3' },
  ]);
  assert.equal(faqs.length, 2);
  assert.deepEqual(
    faqs.map((f) => f.question),
    ['Q1', 'Q3']
  );
});

test('getAvailableProductSections shows tabs only for populated sections', () => {
  const tabs = getAvailableProductSections({
    fullDescription: '<p>Full overview</p>',
    gallery: [],
    features: [{ title: 'Fast', description: 'Speed' }],
    technicalDetails: {},
    reviews: [],
    faqs: [{ question: 'Q', answer: 'A', isActive: false }],
  });
  assert.deepEqual(
    tabs.map((t) => t.id),
    ['overview', 'features']
  );
});

test('buildProductSeoProps maps PortfolioItem.seo schema fields cleanly', () => {
  const props = buildProductSeoProps(
    {
      title: 'E-Commerce Store',
      slug: 'ecommerce-store',
      shortDescription: 'Fast storefront',
      featuredImage: '/uploads/cover.jpg',
      seo: {
        metaTitle: 'Custom SEO Title',
        metaDescription: 'Custom SEO Desc',
        robotsIndex: true,
        robotsFollow: false,
      },
    },
    {},
    'https://kbrdigital.onrender.com'
  );
  assert.equal(props.seoData.title, 'Custom SEO Title');
  assert.equal(props.seoData.metaDescription, 'Custom SEO Desc');
  assert.equal(props.seoData.robots, 'index, nofollow');
  assert.equal(props.seoData.canonicalUrl, 'https://kbrdigital.onrender.com/products/ecommerce-store');
});

test('sanitizeRichProductHtml strips script tags and inline event handlers', () => {
  const dirty = '<p onclick="evil()">Safe</p><script>alert(1)</script><a href="javascript:bad()">Click</a>';
  const clean = sanitizeRichProductHtml(dirty);
  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('onclick='), false);
  assert.equal(clean.includes('javascript:'), false);
});
