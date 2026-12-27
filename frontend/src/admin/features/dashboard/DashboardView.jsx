import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api.js';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import {
  Compass,
  Package,
  Inbox,
  Plus,
  RefreshCw,
  Image as ImageIcon,
  Sparkles,
  Settings,
  ArrowRight,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export function DashboardView({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard');
      if (res.success) setData(res.data);
    } catch (err) {
      console.error('Failed to load dashboard metrics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading && !data) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading Travel Solution CMS dashboard...
      </div>
    );
  }

  const summary = data?.summary || {};
  const recentEnquiries = data?.recentEnquiries || [];
  const recentDestinations = data?.recentDestinations || [];
  const recentPackages = data?.recentPackages || [];

  const kpiCards = [
    { label: 'Total Destinations', value: summary.destinations?.total ?? 0, icon: Compass, color: '#0D9488', bg: 'rgba(13,148,136,0.12)', route: 'destinations' },
    { label: 'Published Destinations', value: summary.destinations?.published ?? 0, icon: CheckCircle2, color: '#059669', bg: 'rgba(5,150,105,0.12)', route: 'destinations' },
    { label: 'Total Tour Packages', value: summary.packages?.total ?? 0, icon: Package, color: '#3B66D4', bg: 'rgba(59,102,212,0.12)', route: 'packages' },
    { label: 'Published Packages', value: summary.packages?.published ?? 0, icon: CheckCircle2, color: '#2563EB', bg: 'rgba(37,99,235,0.12)', route: 'packages' },
    { label: 'Total Enquiries', value: summary.contacts?.total ?? 0, icon: Inbox, color: '#7C3AED', bg: 'rgba(124,58,237,0.12)', route: 'contacts' },
    { label: 'Pending Enquiries', value: summary.contacts?.new ?? 0, icon: Clock, color: '#D97706', bg: 'rgba(217,119,6,0.12)', route: 'contacts' },
  ];

  const quickActions = [
    { label: 'Add Destination', icon: Compass, route: 'destinations/create', primary: true },
    { label: 'Create Tour Package', icon: Package, route: 'packages/create', primary: true },
    { label: 'View Enquiries', icon: Inbox, route: 'contacts' },
    { label: 'Media Library', icon: ImageIcon, route: 'media' },
    { label: 'AI Studio', icon: Sparkles, route: 'ai-studio' },
    { label: 'Site Settings', icon: Settings, route: 'settings' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, margin: 0 }}>Dashboard</h1>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '4px 0 0' }}>
            Live overview of destinations, tour packages, and customer enquiries.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={fetchDashboard} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* 6 Focused KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.route)}
              style={{
                textAlign: 'left',
                padding: '16px',
                borderRadius: '12px',
                border: '1px solid var(--border)',
                background: 'var(--bg-surface)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12.5px', color: 'var(--text-muted)', fontWeight: 500 }}>{card.label}</span>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: card.bg, color: card.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={16} />
                </div>
              </div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--text-primary)' }}>{card.value}</div>
            </button>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div style={{ padding: '16px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-surface)' }}>
        <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Quick Actions
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {quickActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.label}
                type="button"
                className={`btn btn-sm ${act.primary ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => onNavigate(act.route)}
              >
                <Icon size={14} /> {act.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Clean Live Lists */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
        {/* Recent Enquiries */}
        <section style={{ padding: '16px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-surface)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 600, margin: 0 }}>Recent Enquiries</h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('contacts')}>
              View all <ArrowRight size={12} />
            </button>
          </div>
          {recentEnquiries.length === 0 ? (
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>No enquiries received yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {recentEnquiries.map((enq) => (
                <div key={enq._id} style={{ padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>{enq.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
                      {enq.packageTitle || enq.subject}
                    </div>
                  </div>
                  <StatusBadge status={enq.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recently Updated Destinations */}
        <section style={{ padding: '16px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-surface)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 600, margin: 0 }}>Recent Destinations</h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('destinations')}>
              View all <ArrowRight size={12} />
            </button>
          </div>
          {recentDestinations.length === 0 ? (
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              No destinations yet.{' '}
              <button type="button" className="btn btn-secondary btn-sm" style={{ marginLeft: '6px' }} onClick={() => onNavigate('destinations/create')}>
                <Plus size={12} /> Add one
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {recentDestinations.map((dest) => (
                <button
                  key={dest._id}
                  type="button"
                  onClick={() => onNavigate(`destinations/edit/${dest._id}`)}
                  style={{ textAlign: 'left', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{dest.title}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{[dest.region, dest.country].filter(Boolean).join(', ') || 'Location unset'}</div>
                  </div>
                  <StatusBadge status={dest.status} />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Recently Updated Tour Packages */}
        <section style={{ padding: '16px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-surface)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 600, margin: 0 }}>Recent Tour Packages</h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('packages')}>
              View all <ArrowRight size={12} />
            </button>
          </div>
          {recentPackages.length === 0 ? (
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              No tour packages yet.{' '}
              <button type="button" className="btn btn-secondary btn-sm" style={{ marginLeft: '6px' }} onClick={() => onNavigate('packages/create')}>
                <Plus size={12} /> Create one
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {recentPackages.map((pkg) => (
                <button
                  key={pkg._id}
                  type="button"
                  onClick={() => onNavigate(`packages/edit/${pkg._id}`)}
                  style={{ textAlign: 'left', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{pkg.title}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {pkg.primaryDestination?.title || 'Unlinked'} · {pkg.durationDays}D/{pkg.durationNights}N
                    </div>
                  </div>
                  <StatusBadge status={pkg.status} />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
