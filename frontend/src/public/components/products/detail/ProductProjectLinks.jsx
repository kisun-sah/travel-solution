import React from 'react';
import {
  ExternalLink,
  Globe,
  Play,
  Github,
  BookOpen,
  Video,
  ShoppingCart,
  Download,
  Shield,
} from 'lucide-react';
import { getProductProjectActions, getProductTechnicalSpecs } from '../../../utils/productHelpers';

const LINK_ICON_MAP = {
  liveUrl: Globe,
  demoUrl: Play,
  githubUrl: Github,
  adminDemoUrl: Shield,
  documentationUrl: BookOpen,
  videoUrl: Video,
  clientWebsiteUrl: Globe,
  purchaseUrl: ShoppingCart,
  downloadUrl: Download,
};

export default function ProductProjectLinks({ product }) {
  if (!product) return null;

  const actions = getProductProjectActions(product);
  const specs = getProductTechnicalSpecs(product.technicalDetails);

  if (actions.length === 0 && specs.length === 0) return null;

  return (
    <div className="space-y-6">
      {actions.length > 0 && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mb-4">
            Key Links &amp; Resources
          </h3>
          <div className="space-y-2.5">
            {actions.map((action) => {
              const Icon = LINK_ICON_MAP[action.key] || ExternalLink;
              return (
                <a
                  key={action.key}
                  href={action.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-slate-200/90 hover:border-blue-300 hover:bg-blue-50/50 text-slate-800 hover:text-[#3B66D4] transition-all group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#3B66D4] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-bold truncate">{action.label}</span>
                  </div>
                  <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-[#3B66D4] shrink-0" />
                </a>
              );
            })}
          </div>
        </div>
      )}

      {specs.length > 0 && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mb-4">
            Product Specifications
          </h3>
          <dl className="divide-y divide-slate-100">
            {specs.map((spec) => (
              <div key={spec.label} className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
                <dt className="text-slate-500 font-medium">{spec.label}</dt>
                <dd className="text-slate-900 font-bold text-right">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
