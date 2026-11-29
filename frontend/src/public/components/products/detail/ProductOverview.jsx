import React from 'react';
import { sanitizeRichProductHtml } from '../../../utils/productHelpers';

export default function ProductOverview({ fullDescription }) {
  if (!fullDescription || !String(fullDescription).trim()) return null;

  const cleanHtml = sanitizeRichProductHtml(fullDescription);
  const hasBlockTags = /<(?:p|h[1-6]|ul|ol|table|blockquote|pre|div)\b/i.test(cleanHtml);

  return (
    <section
      id="product-section-overview"
      className="scroll-mt-36 bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/80 shadow-xs"
    >
      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-4 pb-3 border-b border-slate-100">
        About This Product
      </h2>

      {hasBlockTags ? (
        <div
          className="rich-article-content text-slate-700 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: cleanHtml }}
        />
      ) : (
        <div className="rich-article-content text-slate-700 leading-relaxed whitespace-pre-line">
          {fullDescription}
        </div>
      )}
    </section>
  );
}
