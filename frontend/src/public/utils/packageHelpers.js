export function formatDuration(days, nights) {
  const d = Number(days);
  const n = Number(nights);
  if (!Number.isFinite(d) || d <= 0) return '';
  const dayLabel = `${d} Day${d === 1 ? '' : 's'}`;
  if (Number.isFinite(n) && n >= 0) return `${dayLabel} / ${n} Night${n === 1 ? '' : 's'}`;
  return dayLabel;
}

export function formatPackagePrice(startingPrice, currency = 'USD', priceUnit = 'per person') {
  if (startingPrice === null || startingPrice === undefined || startingPrice === '') return null;
  const numeric = Number(startingPrice);
  if (!Number.isFinite(numeric) || numeric < 0) return null;
  const code = String(currency || 'USD').trim().toUpperCase();
  let formatted;
  try {
    formatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: code, maximumFractionDigits: numeric % 1 === 0 ? 0 : 2 }).format(numeric);
  } catch {
    formatted = `${code} ${numeric.toLocaleString('en-US')}`;
  }
  return { amountText: formatted, unitLabel: priceUnit === 'per group' ? 'per group' : 'per person' };
}

export function formatGroupSize(groupSize) {
  if (!groupSize) return '';
  const min = Number(groupSize.min);
  const max = Number(groupSize.max);
  const hasMin = Number.isFinite(min) && min >= 1;
  const hasMax = Number.isFinite(max) && max >= 1;
  if (hasMin && hasMax) return min === max ? `${min} traveler${min === 1 ? '' : 's'}` : `${min}–${max} travelers`;
  if (hasMin) return `From ${min} traveler${min === 1 ? '' : 's'}`;
  if (hasMax) return `Up to ${max} traveler${max === 1 ? '' : 's'}`;
  return '';
}

export function buildWhatsAppEnquiryUrl(phone, { packageTitle = '', siteName = '' } = {}) {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (!digits) return null;
  const msg = packageTitle
    ? `Hello! I would like to enquire about the tour package "${packageTitle}"${siteName ? ` at ${siteName}` : ''}.`
    : `Hello! I would like help planning a trip${siteName ? ` with ${siteName}` : ''}.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export function buildTouristTripJsonLd(pkg, { canonicalUrl = '', siteName = '' } = {}) {
  if (!pkg || !pkg.title) return null;
  const ld = { '@context': 'https://schema.org', '@type': 'TouristTrip', name: pkg.title, description: pkg.shortDescription || '' };
  if (canonicalUrl) ld.url = canonicalUrl;
  if (pkg.featuredImage) ld.image = pkg.featuredImage;
  if (pkg.tripStyle) ld.touristType = pkg.tripStyle;
  if (pkg.startingPrice !== null && pkg.startingPrice !== undefined && Number(pkg.startingPrice) >= 0) {
    ld.offers = { '@type': 'Offer', price: Number(pkg.startingPrice), priceCurrency: String(pkg.currency || 'USD').toUpperCase(), url: canonicalUrl || undefined };
  }
  if (siteName) ld.provider = { '@type': 'Organization', name: siteName };
  return ld;
}

export function groupDestinationsByCountry(destinations = []) {
  const map = new Map();
  for (const dest of destinations) {
    if (!dest) continue;
    const country = String(dest.country || 'Other Destinations').trim();
    if (!map.has(country)) map.set(country, []);
    map.get(country).push(dest);
  }
  return Array.from(map.entries()).map(([country, items]) => ({ country, items }));
}

