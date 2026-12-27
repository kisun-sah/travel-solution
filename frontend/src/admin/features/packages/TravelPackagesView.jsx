import React, { useState, useEffect, useCallback } from 'react';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Plus, Edit2, Trash2, Copy, Star, Compass, MapPin } from 'lucide-react';

export function TravelPackagesView({ onNavigate }) {
  const { addToast, hasPermission } = useAuth();
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [destinations, setDestinations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [destinationFilter, setDestinationFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchStats = useCallback(async () => {
    try { const res = await api.get('/packages/dashboard'); if (res.success) setStats(res.data); } catch { /* ignore */ }
  }, []);

  const fetchMeta = useCallback(async () => {
    try {
      const [dRes, cRes] = await Promise.all([api.get('/destinations', { limit: 100 }), api.get('/packages/categories')]);
      if (dRes.success) setDestinations(dRes.data || []);
      if (cRes.success) setCategories(cRes.data || []);
    } catch { /* ignore */ }
  }, []);

  const fetchPackages = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'all') params.status = statusFilter;
      if (destinationFilter) params.destination = destinationFilter;
      if (categoryFilter) params.category = categoryFilter;
      const res = await api.get('/packages', params);
      if (res.success) {
        setItems(res.data || []);
        setTotalPages(res.meta?.totalPages || 1);
        setTotalItems(res.meta?.total || 0);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load tour packages', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, destinationFilter, categoryFilter, addToast]);

  useEffect(() => { fetchStats(); fetchMeta(); }, [fetchStats, fetchMeta]);
  useEffect(() => { fetchPackages(); }, [fetchPackages]);

  const handleBulk = async (payload, label) => {
    if (!selectedIds.length) return;
    if (payload.action === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected package(s)?`)) return;
    try {
      setBulkBusy(true);
      await api.patch('/packages/bulk', { ids: selectedIds, ...payload });
      addToast(`${label} applied.`, 'success');
      setSelectedIds([]);
      fetchPackages();
      fetchStats();
    } catch (err) {
      addToast(err.message || 'Bulk action failed', 'error');
    } finally {
      setBulkBusy(false);
    }
  };

  const columns = [
    { header: <input type="checkbox" checked={items.length > 0 && selectedIds.length === items.length} onChange={() => setSelectedIds(selectedIds.length === items.length ? [] : items.map((i) => i._id))} />, render: (row) => <input type="checkbox" checked={selectedIds.includes(row._id)} onChange={() => setSelectedIds((prev) => (prev.includes(row._id) ? prev.filter((x) => x !== row._id) : [...prev, row._id]))} /> },
    { header: 'Tour Package', render: (row) => <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}><Compass size={15} /><div><div style={{ fontWeight: 600 }}>{row.title}</div><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{row.category || 'Uncategorized'} · {row.durationDays}D/{row.durationNights}N</div></div></div> },
    { header: 'Destination', render: (row) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><MapPin size={13} />{row.primaryDestination?.title || 'Unlinked'}</span> },
    { header: 'Starting Price', render: (row) => row.startingPrice != null ? <span>{row.currency || 'USD'} {Number(row.startingPrice).toLocaleString()}</span> : <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>On enquiry</span> },
    { header: 'Featured', render: (row) => <button type="button" className="btn btn-secondary btn-sm" onClick={async () => { await api.put(`/packages/${row._id}`, { isFeatured: !row.isFeatured }); fetchPackages(); fetchStats(); }}><Star size={13} fill={row.isFeatured ? '#F59E0B' : 'none'} color={row.isFeatured ? '#F59E0B' : 'currentColor'} /></button> },
    { header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate(`packages/edit/${row._id}`)}><Edit2 size={13} /> Edit</button>
          {hasPermission('packages:create') && <button className="btn btn-secondary btn-sm" onClick={async () => { await api.post(`/packages/${row._id}/duplicate`, {}); addToast('Duplicated as draft.', 'success'); fetchPackages(); fetchStats(); }}><Copy size={13} /></button>}
          {hasPermission('packages:delete') && <button className="btn btn-outline-danger btn-sm" onClick={() => setDeleteTarget(row)}><Trash2 size={13} /></button>}
        </div>
      ),
    },
  ];

  return (
    <div>
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', marginBottom: '14px' }}>
          {[['Total', stats.totalPackages], ['Published', stats.publishedCount], ['Drafts', stats.draftCount], ['Featured', stats.featuredCount]].map(([label, val]) => (
            <div key={label} style={{ padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-surface)' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{label}</div>
              <div style={{ fontSize: '20px', fontWeight: 700 }}>{val ?? 0}</div>
            </div>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <select className="form-control" style={{ width: 'auto' }} value={destinationFilter} onChange={(e) => { setDestinationFilter(e.target.value); setPage(1); }}>
          <option value="">All Destinations</option>
          {destinations.map((d) => <option key={d._id} value={d._id}>{d.title}</option>)}
        </select>
        <select className="form-control" style={{ width: 'auto' }} value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}>
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
        </select>
        {selectedIds.length > 0 && hasPermission('packages:update') && (
          <div style={{ display: 'flex', gap: '6px', marginLeft: 'auto' }}>
            <button className="btn btn-secondary btn-sm" disabled={bulkBusy} onClick={() => handleBulk({ status: 'published' }, 'Publish')}>Publish</button>
            <button className="btn btn-secondary btn-sm" disabled={bulkBusy} onClick={() => handleBulk({ status: 'draft' }, 'Draft')}>Draft</button>
            <button className="btn btn-outline-danger btn-sm" disabled={bulkBusy} onClick={() => handleBulk({ action: 'delete' }, 'Delete')}>Delete</button>
          </div>
        )}
      </div>
      <DataTable title="Travel Services / Tour Packages" subtitle="Manage multi-day itineraries, destination links, pricing, and publishing." columns={columns} data={items} loading={loading} search={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} filterValue={statusFilter} filterOptions={[{ value: 'all', label: 'All Statuses' }, { value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft' }, { value: 'archived', label: 'Archived' }]} onFilterChange={(v) => { setStatusFilter(v); setPage(1); }} page={page} totalPages={totalPages} totalItems={totalItems} onPageChange={setPage} createAction={hasPermission('packages:create') ? <button className="btn btn-primary" onClick={() => onNavigate('packages/create')}><Plus size={16} /> Create Package</button> : null} />
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title="Delete Package" message={`Soft-delete "${deleteTarget?.title}"?`} confirmText="Delete" onConfirm={async () => { try { setDeleting(true); await api.delete(`/packages/${deleteTarget._id}`); setDeleteTarget(null); fetchPackages(); fetchStats(); } finally { setDeleting(false); } }} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </div>
  );
}

