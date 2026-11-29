import React from 'react';
import {
  CheckCircle2,
  Layout,
  Zap,
  ShieldCheck,
  Cpu,
  Globe,
  Layers,
  Sparkles,
  Lock,
  Smartphone,
  BarChart3,
} from 'lucide-react';

const ICON_COMPONENTS = {
  Layout,
  Zap,
  ShieldCheck,
  Shield: ShieldCheck,
  Cpu,
  Globe,
  Layers,
  Sparkles,
  Lock,
  Smartphone,
  BarChart3,
  CheckCircle: CheckCircle2,
  Check: CheckCircle2,
};

export default function ProductFeatures({ features = [] }) {
  const validFeatures = Array.isArray(features) ? features.filter((f) => f && f.title) : [];
  if (validFeatures.length === 0) return null;

  return (
    <section
      id="product-section-features"
      className="scroll-mt-36 bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/80 shadow-xs"
    >
      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-5 pb-3 border-b border-slate-100">
        Key Features
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {validFeatures.map((feat, idx) => {
          const IconComponent = ICON_COMPONENTS[feat.icon] || CheckCircle2;
          return (
            <div
              key={feat._id || `${feat.title}-${idx}`}
              className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 border border-slate-200/70 hover:border-blue-200 transition-colors flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#4F46E5]/10 to-[#06B6D4]/15 text-[#3B66D4] flex items-center justify-center shrink-0">
                <IconComponent className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">
                  {feat.title}
                </h3>
                {feat.description && (
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {feat.description}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
