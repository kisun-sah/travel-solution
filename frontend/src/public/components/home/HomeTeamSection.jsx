import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { User } from 'lucide-react';
import { resolveMediaUrl } from '../../lib/api';

function TeamPortrait({ src, alt }) {
  const [failed, setFailed] = useState(false);
  const resolved = src ? resolveMediaUrl(src) : '';

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
      />
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-300">
      <User className="w-16 h-16" />
    </div>
  );
}

export default function HomeTeamSection({ team = [] }) {
  const members = useMemo(() => {
    if (!Array.isArray(team)) return [];
    return team
      .filter((m) => m && (!m.status || m.status === 'active'))
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
      .slice(0, 4);
  }, [team]);

  if (members.length === 0) return null;

  return (
    <section
      className="w-full py-16 sm:py-20 bg-white"
      aria-label="Our team"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Row (matches reference image: title + short description left, Read more button right) */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-10 sm:mb-12">
          <div className="max-w-xl">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Our team
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Meet the travel planners, destination specialists, and support coordinators behind
              every thoughtfully crafted journey.
            </p>
          </div>

          <Link
            to="/our-team"
            className="inline-flex items-center justify-center shrink-0 px-5 py-2.5 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-800 hover:border-brand-secondary hover:text-brand-secondary transition-colors shadow-xs w-fit"
          >
            Read more
          </Link>
        </div>

        {/* 4-Column Minimalist Portrait Grid */}
        <div
          className={`grid gap-6 ${
            members.length === 1
              ? 'grid-cols-1 max-w-xs'
              : members.length === 2
              ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl'
              : members.length === 3
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {members.map((member, idx) => (
            <Link
              key={member._id || member.name || idx}
              to="/our-team"
              className="group flex flex-col"
            >
              <div className="aspect-[4/5] w-full rounded-2xl bg-[#ECEEEF] overflow-hidden">
                <TeamPortrait src={member.portrait} alt={member.name} />
              </div>

              <div className="mt-3.5">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-brand-secondary transition-colors">
                  {member.name}
                </h3>
                {member.designation && (
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    {member.designation}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
