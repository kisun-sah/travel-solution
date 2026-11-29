import React, { useState, useEffect } from 'react';
import { Package } from 'lucide-react';
import { resolveMediaUrl } from '../../lib/api';

export default function ProductImage({
  src,
  alt,
  className = '',
  wrapperClassName = '',
  lazy = true,
  fallbackLabel = 'Digital Product Preview',
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const resolvedSrc = src ? resolveMediaUrl(src) : '';

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] text-white/80 p-6 text-center ${wrapperClassName}`}
      >
        <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mb-2.5">
          <Package className="w-6 h-6 text-cyan-300" />
        </div>
        <span className="text-xs font-semibold text-blue-100/90 line-clamp-1">
          {alt || fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt || fallbackLabel}
      loading={lazy ? 'lazy' : 'eager'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
