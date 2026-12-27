import React, { useState, useEffect, useCallback } from 'react';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Plus, Edit2, Trash2, MapPin, Star, Package, Eye } from 'lucide-react';

export function DestinationsView({ onNavigate }) {
  const { addToast, hasPermission } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [countries, setCountries] = useState([]);
  const [regions, setRegions] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchLocations = useCallback(async () => {
    try {
      const res = await api.get('/destinations/meta/locations');
      if (res.success && res.data) {
        setCountries(res.data.countries || []);
        setRegions(res.data.regions || []);
      }
    } catch { /* non-blocking */ }
  }, []);

  const fetchDestinations = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'all') params.status = statusFilter;
      if (countryFilter) params.country = countryFilter;
      if (regionFilter) params.region = regionFilter;
      const res = await api.get('/destinations', params);
      if (res.success) {
        setItems(res.data || []);
        setTotalPages(res.meta?.totalPages || 1);
        setTotalItems(res.meta?.total || 0);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load destinations', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, countryFilter, regionFilter, addToast]);

  useEffect(() => { fetchLocations(); }, [fetchLocations]);
  useEffect(() => { fetchDestinations(); }, [fetchDestinations]);

  const handleTogglePublish = async (dest) => {
    const nextStatus = dest.status === 'published' ? 'draft' : 'published';
    try {
      const res = await api.put(`/destinations/${dest._id}`, { status: nextStatus });
      if (res.success) {
        addToast(`"${dest.title}" set to ${nextStatus}.`, 'success');
        fetchDestinations();
      }
    } catch (err) {
      addToast(err.message || 'Update failed', 'error');
    }
  };

  const handleDelete = async (force = false) => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await api.delete(`/destinations/${deleteTarget._id}${force ? '?force=true' : ''}`);
      addToast(`Destination "${deleteTarget.title}" deleted.`, 'success');
      setDeleteTarget(null);
      fetchDestinations();
      fetchLocations();
    } catch (err) {
      addToast(err.message || 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Destination',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {row.featuredImage ? (
            <img src={row.featuredImage} alt={row.title} style={{ width: '48px', height: '36px', objectFit: 'cover', borderRadius: '6px' }} />
          ) : (
            <div style={{ width: '48px', height: '36px', borderRadius: '6px', background: 'var(--bg-canvas)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MapPin size={15} /></div>
          )}
          <div>
            <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>{row.title}{row.featured && <Star size={12} fill="#F59E0B" color="#F59E0B" />}</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>/{row.slug}</div>
          </div>
        </div>
      ),
    },
    { header: 'Location', render: (row) => <span>{[row.city, row.region, row.country].filter(Boolean).join(', ') || '—'}</span> },
    { header: 'Packages', render: (row) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Package size={13} />{row.packageCount || 0}</span> },
    { header: 'Best Season', render: (row) => <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>{row.bestSeason || '—'}</span> },
    { header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          {hasPermission('destinations:update') && (
            <button className="btn btn-secondary btn-sm" onClick={() => handleTogglePublish(row)}><Eye size={13} /> {row.status === 'published' ? 'Unpublish' : 'Publish'}</button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate(`destinations/edit/${row._id}`)}><Edit2 size={13} /> Edit</button>
          {hasPermission('destinations:delete') && (
            <button className="btn btn-outline-danger btn-sm" onClick={() => setDeleteTarget(row)}><Trash2 size={13} /></button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <select className="form-control" style={{ width: 'auto', minWidth: '160px' }} value={countryFilter} onChange={(e) => { setCountryFilter(e.target.value); setPage(1); }}>
          <option value="">All Countries</option>
          {countries.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="form-control" style={{ width: 'auto', minWidth: '160px' }} value={regionFilter} onChange={(e) => { setRegionFilter(e.target.value); setPage(1); }}>
          <option value="">All Regions</option>
          {regions.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <DataTable
        title="Destinations"
        subtitle="Manage travel countries, regions, cities, highlights, galleries, and publishing."
        columns={columns}
        data={items}
        loading={loading}
        search={search}
        onSearchChange={(val) => { setSearch(val); setPage(1); }}
        filterValue={statusFilter}
        filterOptions={[{ value: 'all', label: 'All Statuses' }, { value: 'published', label: 'Published' }, { value: 'draft', label: 'Draft' }, { value: 'archived', label: 'Archived' }]}
        onFilterChange={(val) => { setStatusFilter(val); setPage(1); }}
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        onPageChange={setPage}
        createAction={hasPermission('destinations:create') ? <button className="btn btn-primary" onClick={() => onNavigate('destinations/create')}><Plus size={16} /> Add Destination</button> : null}
      />
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Destination"
        message={deleteTarget?.packageCount > 0 ? `"${deleteTarget.title}" is linked to ${deleteTarget.packageCount} package(s). Packages will NOT be cascade-deleted.` : `Delete "${deleteTarget?.title}"?`}
        confirmText={deleteTarget?.packageCount > 0 ? 'Remove Anyway' : 'Delete'}
        onConfirm={() => handleDelete(deleteTarget?.packageCount > 0)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}

