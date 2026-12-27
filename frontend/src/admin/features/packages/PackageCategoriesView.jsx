import React, { useState, useEffect, useCallback } from 'react';
import { DataTable } from '../../components/ui/DataTable.jsx';
import { Modal } from '../../components/ui/Modal.jsx';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Plus, Edit2, Trash2, Tag } from 'lucide-react';

export function PackageCategoriesView() {
  const { addToast, hasPermission } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', slug: '', description: '', status: 'active', order: 0 });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/packages/categories');
      if (res.success) setCategories(res.data || []);
    } catch (err) {
      addToast(err.message || 'Failed to load package categories', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const handleSave = async () => {
    if (!form.name.trim()) return addToast('Category name is required.', 'error');
    try {
      setSaving(true);
      const res = editing ? await api.put(`/packages/categories/${editing._id}`, form) : await api.post('/packages/categories', form);
      if (res.success) {
        addToast(`Category ${editing ? 'updated' : 'created'}.`, 'success');
        setModalOpen(false);
        fetchCategories();
      }
    } catch (err) {
      addToast(err.message || 'Failed to save category', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await api.delete(`/packages/categories/${deleteTarget._id}${deleteTarget.packageCount > 0 ? '?force=true' : ''}`);
      addToast('Package category deleted.', 'success');
      setDeleteTarget(null);
      fetchCategories();
    } catch (err) {
      addToast(err.message || 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { header: 'Category', render: (row) => <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Tag size={14} color="var(--primary)" /><div><div style={{ fontWeight: 600 }}>{row.name}</div><div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{row.slug}</div></div></div> },
    { header: 'Packages', render: (row) => <span>{row.packageCount || 0}</span> },
    { header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          {hasPermission('packages:update') && <button className="btn btn-secondary btn-sm" onClick={() => { setEditing(row); setForm({ name: row.name, slug: row.slug, description: row.description || '', status: row.status, order: row.order || 0 }); setModalOpen(true); }}><Edit2 size={13} /> Edit</button>}
          {hasPermission('packages:delete') && <button className="btn btn-outline-danger btn-sm" onClick={() => setDeleteTarget(row)}><Trash2 size={13} /></button>}
        </div>
      ),
    },
  ];

  return (
    <div>
      <DataTable title="Tour Package Categories" subtitle="Dedicated travel taxonomy separate from legacy IT portfolio categories." columns={columns} data={categories} loading={loading} createAction={hasPermission('packages:create') ? <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ name: '', slug: '', description: '', status: 'active', order: categories.length + 1 }); setModalOpen(true); }}><Plus size={16} /> Add Category</button> : null} />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'Create Category'} footer={<><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></>}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div className="form-group"><label className="form-label">Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Slug</label><input className="form-control" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Description</label><textarea className="form-control" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        </div>
      </Modal>
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title="Delete Category" message={`Delete "${deleteTarget?.name}"?`} confirmText="Delete" onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} loading={deleting} />
    </div>
  );
}

