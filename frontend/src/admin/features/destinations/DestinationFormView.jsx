import React, { useState, useEffect, useCallback } from 'react';
import { FormPageShell } from '../../components/common/FormPageShell.jsx';
import { RichTextEditor } from '../../components/common/RichTextEditor.jsx';
import { SEOPanel } from '../../components/common/SEOPanel.jsx';
import { MediaPickerModal } from '../../components/common/MediaPickerModal.jsx';
import { ContextualAiAssistant, mergeAiFormPatch } from '../../components/common/ContextualAiAssistant.jsx';
import { StatusBadge } from '../../components/ui/StatusBadge.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Plus, Trash2, ArrowUp, ArrowDown, Image as ImageIcon, Package, AlertTriangle, Sparkles } from 'lucide-react';

const EMPTY_DEST = {
  title: '', slug: '', shortDescription: '', content: '', country: '', region: '', city: '',
  mapUrl: '', bestSeason: '', climateNotes: '', travelTips: '', highlights: [],
  featuredImage: '', gallery: [], status: 'draft', featured: false, order: 0,
  seo: { title: '', metaDescription: '', canonicalUrl: '', robots: 'index, follow', ogTitle: '', ogDescription: '', ogImage: '' },
};

const SECTIONS = [
  { id: 'basic', label: 'Basic' },
  { id: 'location', label: 'Location' },
  { id: 'travel-info', label: 'Travel Information' },
  { id: 'highlights', label: 'Highlights' },
  { id: 'gallery', label: 'Media Gallery' },
  { id: 'seo', label: 'SEO' },
  { id: 'publishing', label: 'Publishing' },
];

function slugify(value) {
  return String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function DestinationFormView({ destinationId = null, onBack, onSaved }) {
  const { addToast } = useAuth();
  const isEditing = Boolean(destinationId);
  const [form, setForm] = useState(EMPTY_DEST);
  const [linkedPackages, setLinkedPackages] = useState([]);
  const [activeSection, setActiveSection] = useState('basic');
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [mediaModalMode, setMediaModalMode] = useState(null);
  const [aiOpen, setAiOpen] = useState(false);

  const updateField = useCallback((field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res = await api.get(`/destinations/${destinationId}`);
        if (!cancelled && res.success && res.data) {
          setForm({ ...EMPTY_DEST, ...res.data, highlights: res.data.highlights || [], gallery: res.data.gallery || [], seo: { ...EMPTY_DEST.seo, ...(res.data.seo || {}) } });
          setLinkedPackages(res.data.linkedPackages || []);
          setSlugTouched(true);
        }
      } catch (err) {
        if (!cancelled) addToast(err.message || 'Failed to load destination', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [destinationId, isEditing, addToast]);

  const handleSave = async (targetStatus = null) => {
    if (!form.title.trim()) {
      setActiveSection('basic');
      addToast('Destination title is required.', 'error');
      return;
    }
    const finalStatus = targetStatus || form.status;
    if (finalStatus === 'archived' && linkedPackages.some((p) => p.status === 'published')) {
      if (!window.confirm('Archiving this destination hides its published packages publicly. Continue?')) return;
    }
    try {
      setSaving(true);
      const payload = { ...form, slug: slugify(form.slug || form.title), status: finalStatus };
      const res = isEditing ? await api.put(`/destinations/${destinationId}`, payload) : await api.post('/destinations', payload);
      if (res.success) {
        addToast(res.warning || `Destination ${isEditing ? 'updated' : 'created'}.`, res.warning ? 'info' : 'success');
        setIsDirty(false);
        if (onSaved) onSaved(res.data);
      }
    } catch (err) {
      addToast(err.message || 'Failed to save destination', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMediaSelect = (asset) => {
    const url = asset?.url || (typeof asset === 'string' ? asset : '');
    if (!url) return;
    if (mediaModalMode === 'featured') updateField('featuredImage', url);
    else if (mediaModalMode === 'gallery') updateField('gallery', [...form.gallery, { url, caption: '', altText: asset?.altText || form.title, order: form.gallery.length + 1 }]);
    setMediaModalMode(null);
  };

  return (
    <FormPageShell
      title={isEditing ? `Edit Destination: ${form.title || 'Untitled'}` : 'Create Destination'}
      onBack={onBack}
      onSave={() => handleSave()}
      onSaveDraft={() => handleSave('draft')}
      onPublish={() => handleSave('published')}
      saving={saving}
      loading={loading}
      isDirty={isDirty}
      status={form.status}
      extraActions={
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAiOpen(true)}>
          <Sparkles size={14} /> AI Assistant
        </button>
      }
    >
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginBottom: '18px' }}>
        {SECTIONS.map((s) => (
          <button key={s.id} type="button" className={`btn btn-sm ${activeSection === s.id ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveSection(s.id)}>{s.label}</button>
        ))}
      </div>

      {activeSection === 'basic' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="form-group"><label className="form-label">Destination Title *</label><input className="form-control" value={form.title} onChange={(e) => { updateField('title', e.target.value); if (!slugTouched) updateField('slug', slugify(e.target.value)); }} /></div>
          <div className="form-group"><label className="form-label">URL Slug *</label><input className="form-control" value={form.slug} onChange={(e) => { setSlugTouched(true); updateField('slug', slugify(e.target.value)); }} /></div>
          <div className="form-group"><label className="form-label">Short Description</label><textarea className="form-control" rows={3} value={form.shortDescription} onChange={(e) => updateField('shortDescription', e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Overview</label><RichTextEditor value={form.content} onChange={(val) => updateField('content', val)} /></div>
        </div>
      )}

      {activeSection === 'location' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          <div className="form-group"><label className="form-label">Country</label><input className="form-control" value={form.country} onChange={(e) => updateField('country', e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Region</label><input className="form-control" value={form.region} onChange={(e) => updateField('region', e.target.value)} /></div>
          <div className="form-group"><label className="form-label">City / Locality</label><input className="form-control" value={form.city} onChange={(e) => updateField('city', e.target.value)} /></div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}><label className="form-label">Map URL (optional)</label><input className="form-control" value={form.mapUrl} onChange={(e) => updateField('mapUrl', e.target.value)} /></div>
        </div>
      )}

      {activeSection === 'travel-info' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div className="form-group"><label className="form-label">Best Travel Season</label><input className="form-control" value={form.bestSeason} onChange={(e) => updateField('bestSeason', e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Climate Notes</label><textarea className="form-control" rows={3} value={form.climateNotes} onChange={(e) => updateField('climateNotes', e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Travel Tips</label><textarea className="form-control" rows={4} value={form.travelTips} onChange={(e) => updateField('travelTips', e.target.value)} /></div>
        </div>
      )}

      {activeSection === 'highlights' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {form.highlights.map((h, idx) => (
            <div key={idx} style={{ padding: '10px', border: '1px solid var(--border)', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input className="form-control" placeholder="Highlight title" value={h.title} onChange={(e) => updateField('highlights', form.highlights.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))} />
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => updateField('highlights', form.highlights.filter((_, i) => i !== idx))}><Trash2 size={14} /></button>
              </div>
              <textarea className="form-control" rows={2} placeholder="Description" value={h.description} onChange={(e) => updateField('highlights', form.highlights.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))} />
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={() => updateField('highlights', [...form.highlights, { title: '', description: '', order: form.highlights.length + 1 }])}><Plus size={14} /> Add Highlight</button>
        </div>
      )}

      {activeSection === 'gallery' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {form.featuredImage ? <img src={form.featuredImage} alt="" style={{ width: '140px', height: '90px', objectFit: 'cover', borderRadius: '8px' }} /> : <div style={{ width: '140px', height: '90px', border: '1px dashed var(--border)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ImageIcon size={20} /></div>}
            <button type="button" className="btn btn-secondary" onClick={() => setMediaModalMode('featured')}>Choose Cover Image</button>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <label className="form-label" style={{ margin: 0 }}>Gallery ({form.gallery.length})</label>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMediaModalMode('gallery')}><Plus size={14} /> Add Image</button>
            </div>
            {form.gallery.map((g, idx) => (
              <div key={idx} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr auto', gap: '8px', alignItems: 'center', marginBottom: '8px', padding: '8px', border: '1px solid var(--border)', borderRadius: '8px' }}>
                <img src={g.url} alt="" style={{ width: '80px', height: '54px', objectFit: 'cover', borderRadius: '6px' }} />
                <input className="form-control" placeholder="Caption" value={g.caption || ''} onChange={(e) => updateField('gallery', form.gallery.map((x, i) => (i === idx ? { ...x, caption: e.target.value } : x)))} />
                <input className="form-control" placeholder="Alt text" value={g.altText || ''} onChange={(e) => updateField('gallery', form.gallery.map((x, i) => (i === idx ? { ...x, altText: e.target.value } : x)))} />
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={idx === 0} onClick={() => { const c = [...form.gallery];[c[idx - 1], c[idx]] = [c[idx], c[idx - 1]]; updateField('gallery', c); }}><ArrowUp size={13} /></button>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={idx === form.gallery.length - 1} onClick={() => { const c = [...form.gallery];[c[idx + 1], c[idx]] = [c[idx], c[idx + 1]]; updateField('gallery', c); }}><ArrowDown size={13} /></button>
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => updateField('gallery', form.gallery.filter((_, i) => i !== idx))}><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSection === 'seo' && <SEOPanel seo={form.seo} onChange={(s) => updateField('seo', s)} fallbackTitle={form.title} fallbackDescription={form.shortDescription} />}

      {activeSection === 'publishing' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
            <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={form.status} onChange={(e) => updateField('status', e.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></div>
            <div className="form-group"><label className="form-label">Order</label><input type="number" className="form-control" value={form.order} onChange={(e) => updateField('order', Number(e.target.value) || 0)} /></div>
            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '26px' }}><input id="dest-feat" type="checkbox" checked={Boolean(form.featured)} onChange={(e) => updateField('featured', e.target.checked)} /><label htmlFor="dest-feat" style={{ margin: 0 }}>Featured Destination</label></div>
          </div>
          {form.status === 'archived' && linkedPackages.some((p) => p.status === 'published') && (
            <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.4)', display: 'flex', gap: '8px', fontSize: '13px' }}>
              <AlertTriangle size={16} color="#D97706" />
              <span>Archiving hides linked published packages publicly without deleting them.</span>
            </div>
          )}
          {isEditing && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}><Package size={15} /> Linked Tour Packages ({linkedPackages.length})</h4>
              {linkedPackages.map((p) => (
                <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', marginTop: '6px' }}>
                  <span>{p.title} ({p.durationDays}D/{p.durationNights}N)</span><StatusBadge status={p.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {mediaModalMode && <MediaPickerModal isOpen={Boolean(mediaModalMode)} onClose={() => setMediaModalMode(null)} onSelect={handleMediaSelect} />}
      <ContextualAiAssistant
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        moduleKey="destination"
        moduleLabel="Destination"
        currentFields={form}
        imageUrl={form.featuredImage}
        quickActions={[
          { label: 'Generate Description', prompt: 'Generate a factual shortDescription and rich HTML content overview for this destination.' },
          { label: 'Suggest Highlights', prompt: 'Suggest 4-6 factual destination highlights with title and description.' },
          { label: 'Travel Tips & Season', prompt: 'Suggest bestSeason, climateNotes, and practical travelTips for this destination.' },
          { label: 'Generate SEO', prompt: 'Generate concise SEO title (<=60 chars) and metaDescription (<=155 chars).' },
          { label: 'Improve Copy', prompt: 'Improve the clarity and tone of existing description without inventing unverified facts.' },
        ]}
        onApplyField={(field, value) => {
          setForm((prev) => mergeAiFormPatch(prev, { [field]: value }));
          setIsDirty(true);
        }}
        onApplyAll={(patch) => {
          setForm((prev) => mergeAiFormPatch(prev, patch));
          setIsDirty(true);
        }}
      />
    </FormPageShell>
  );
}

