import React, { useState } from 'react';
import { Expand, Images } from 'lucide-react';
import ProductImage from '../ProductImage';
import LightboxModal from '../../common/LightboxModal';

export default function ProductGallery({ gallery = [], productTitle = '' }) {
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const validImages = Array.isArray(gallery) ? gallery.filter((g) => g && g.url) : [];
  if (validImages.length === 0) return null;

  const openAt = (index) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);
  const prevImage = () =>
    setLightboxIndex((prev) => (prev > 0 ? prev - 1 : validImages.length - 1));
  const nextImage = () =>
    setLightboxIndex((prev) => (prev < validImages.length - 1 ? prev + 1 : 0));

  return (
    <section
      id="product-section-gallery"
      className="scroll-mt-36 bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/80 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <Images className="w-5 h-5 text-[#3B66D4]" />
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Product Gallery
          </h2>
        </div>

        <button
          type="button"
          onClick={() => openAt(0)}
          className="text-xs sm:text-sm font-bold text-[#3B66D4] hover:underline"
        >
          View All ({validImages.length})
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {validImages.map((item, idx) => (
          <button
            key={item._id || `${item.url}-${idx}`}
            type="button"
            onClick={() => openAt(idx)}
            className="group relative aspect-[16/10] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/80 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
          >
            <ProductImage
              src={item.url}
              alt={item.altText || item.caption || `${productTitle} screenshot ${idx + 1}`}
              lazy
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-slate-900 text-xs font-bold shadow-md">
                <Expand className="w-3.5 h-3.5" />
                <span>Preview</span>
              </span>
            </div>
          </button>
        ))}
      </div>

      {lightboxIndex !== null && (
        <LightboxModal
          images={validImages}
          currentIndex={lightboxIndex}
          onClose={closeLightbox}
          onPrev={prevImage}
          onNext={nextImage}
        />
      )}
    </section>
  );
}
