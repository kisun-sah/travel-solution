import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Users,
  X,
  Mail,
  Linkedin,
  Twitter,
  Github,
  ArrowUpRight,
} from 'lucide-react';
import { getTeam, resolveMediaUrl } from '../lib/api';
import { useCms } from '../context/CmsContext';
import SEOHead from '../components/layout/SEOHead';

function isSafeHttpUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

function MemberPortrait({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  const resolved = src ? resolveMediaUrl(src) : '';

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover object-top ${className}`}
      />
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-300">
      <User className="w-16 h-16" />
    </div>
  );
}

function TeamMemberModal({ member, onClose }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [onClose]);

  if (!member) return null;

  const socials = member.socialLinks || {};
  const hasSocials = Boolean(
    isSafeHttpUrl(socials.linkedin) ||
      isSafeHttpUrl(socials.twitter) ||
      isSafeHttpUrl(socials.github) ||
      socials.email
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${member.name} profile details`}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 grid grid-cols-1 md:grid-cols-12"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close member profile"
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-brand-secondary text-slate-700 hover:text-white border border-slate-200/80 flex items-center justify-center shadow-md transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left: Large Portrait */}
        <div className="md:col-span-5 bg-[#ECEEEF] aspect-[4/5] md:aspect-auto md:min-h-[460px] overflow-hidden">
          <MemberPortrait src={member.portrait} alt={member.name} />
        </div>

        {/* Right: Member Bio & Links */}
        <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          {member.designation && (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-brand-primary/10 text-brand-primary text-xs font-bold uppercase tracking-wider w-fit mb-3">
              {member.designation}
            </span>
          )}

          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {member.name}
          </h2>

          {member.bio ? (
            <p className="mt-5 text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
              {member.bio}
            </p>
          ) : (
            <p className="mt-5 text-sm text-slate-400 italic">
              Profile bio coming soon.
            </p>
          )}

          {hasSocials && (
            <div className="mt-8 pt-6 border-t border-slate-100">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                Connect
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {socials.email && (
                  <a
                    href={`mailto:${socials.email}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-primary hover:bg-brand-secondary text-white text-xs font-bold transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </a>
                )}
                {isSafeHttpUrl(socials.linkedin) && (
                  <a
                    href={socials.linkedin.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 hover:border-brand-secondary text-slate-700 hover:text-brand-secondary text-xs font-bold transition-colors"
                  >
                    <Linkedin className="w-3.5 h-3.5" />
                    <span>LinkedIn</span>
                  </a>
                )}
                {isSafeHttpUrl(socials.twitter) && (
                  <a
                    href={socials.twitter.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 hover:border-brand-secondary text-slate-700 hover:text-brand-secondary text-xs font-bold transition-colors"
                  >
                    <Twitter className="w-3.5 h-3.5" />
                    <span>Twitter</span>
                  </a>
                )}
                {isSafeHttpUrl(socials.github) && (
                  <a
                    href={socials.github.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 hover:border-brand-secondary text-slate-700 hover:text-brand-secondary text-xs font-bold transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function TeamPage() {
  const { settings } = useCms();
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getTeam();
        if (!cancelled) {
          setTeam(Array.isArray(res) ? res : []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load team members.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeMembers = useMemo(
    () =>
      team
        .filter((m) => m && (!m.status || m.status === 'active'))
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0)),
    [team]
  );

  const siteName = settings?.siteName || 'Travel Solution';

  return (
    <div className="pt-28 sm:pt-32 pb-20 bg-[#F8FAFC] min-h-screen">
      <SEOHead
        title={`Our Team — ${siteName}`}
        description={`Meet the travel specialists, planners, and team members behind ${siteName}.`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand-primary/10 text-brand-primary text-xs font-bold uppercase tracking-wider mb-4">
            <Users className="w-3.5 h-3.5" />
            <span>Our Team</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">
            Meet the People Behind Your Journey
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
            Select any team member card to view their full profile, experience, and contact details.
          </p>
        </div>

        {error && (
          <div className="mb-8 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm text-center">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="space-y-3">
                <div className="aspect-[4/5] rounded-2xl bg-slate-200/80 animate-pulse" />
                <div className="h-4 w-2/3 rounded bg-slate-200 animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-slate-100 animate-pulse" />
              </div>
            ))}
          </div>
        ) : activeMembers.length === 0 ? (
          <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-xs">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900">No team members published yet</h2>
            <p className="text-sm text-slate-500 mt-1">
              Team profiles added in the Admin CMS will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-7">
            {activeMembers.map((member, idx) => (
              <button
                key={member._id || member.name || idx}
                type="button"
                onClick={() => setSelectedMember(member)}
                className="group text-left bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs hover:shadow-xl hover:border-brand-secondary/60 transition-all duration-300 flex flex-col cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-primary"
              >
                <div className="relative aspect-[4/5] w-full rounded-xl bg-[#ECEEEF] overflow-hidden">
                  <MemberPortrait
                    src={member.portrait}
                    alt={member.name}
                    className="transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/95 text-brand-primary group-hover:bg-brand-secondary group-hover:text-white flex items-center justify-center shadow-md opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>

                <div className="pt-3.5 px-1 pb-1">
                  <h2 className="text-base font-bold text-slate-900 group-hover:text-brand-secondary transition-colors">
                    {member.name}
                  </h2>
                  {member.designation && (
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{member.designation}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Big Profile Popup Modal */}
      <AnimatePresence>
        {selectedMember && (
          <TeamMemberModal
            member={selectedMember}
            onClose={() => setSelectedMember(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
