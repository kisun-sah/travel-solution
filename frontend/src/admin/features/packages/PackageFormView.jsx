import React, { useState, useEffect, useCallback } from 'react';
import { FormPageShell } from '../../components/common/FormPageShell.jsx';
import { RichTextEditor } from '../../components/common/RichTextEditor.jsx';
import { SEOPanel } from '../../components/common/SEOPanel.jsx';
import { MediaPickerModal } from '../../components/common/MediaPickerModal.jsx';
import { ContextualAiAssistant, mergeAiFormPatch } from '../../components/common/ContextualAiAssistant.jsx';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Plus, Trash2, ArrowUp, ArrowDown, Image as ImageIcon, ExternalLink, Sparkles } from 'lucide-react';

const EMPTY_PACKAGE = {
  title: '', slug: '', shortDescription: '', fullDescription: '', category: '', tripStyle: '',
  primaryDestination: '', additionalDestinations: [], durationDays: 1, durationNights: 0,
  startingPrice: '', currency: 'USD', priceUnit: 'per person', groupSize: { min: '', max: '' },
  difficulty: '', highlights: [], itinerary: [], inclusions: [], exclusions: [], departureInfo: '',
  featuredImage: '', gallery: [], reviews: [], faqs: [], enquiryCtaLabel: 'Enquire About This Package',
  status: 'draft', isFeatured: false, order: 0,
  seo: { title: '', metaDescription: '', canonicalUrl: '', robots: 'index, follow', ogTitle: '', ogDescription: '', ogImage: '' },
};

const TABS = [
  { id: 'basic', label: 'Basic & Destination' },
  { id: 'pricing', label: 'Pricing & Duration' },
  { id: 'itinerary', label: 'Itinerary' },
  { id: 'details', label: 'Trip Details' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'faqs', label: 'FAQs' },
  { id: 'seo', label: 'SEO' },
  { id: 'publishing', label: 'Publishing' },
];

function slugify(value) {
  return String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function PackageFormView({ packageId = null, onBack, onSaved }) {
  const { addToast } = useAuth();
  const isEditing = Boolean(packageId);
  const [form, setForm] = useState(EMPTY_PACKAGE);
  const [destinations, setDestinations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeTab, setActiveTab] = useState('basic');
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [errors, setErrors] = useState([]);
  const [mediaModalMode, setMediaModalMode] = useState(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [newInc, setNewInc] = useState('');
  const [newExc, setNewExc] = useState('');

  const updateField = useCallback((field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [dRes, cRes] = await Promise.all([api.get('/destinations', { limit: 100 }), api.get('/packages/categories')]);
        if (dRes.success) setDestinations(dRes.data || []);
        if (cRes.success) setCategories(cRes.data || []);
      } catch { /* ignore */ }
    })();
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const res = await api.get(`/packages/${packageId}`);
        if (!cancelled && res.success && res.data) {
          const d = res.data;
          setForm({
            ...EMPTY_PACKAGE, ...d,
            primaryDestination: d.primaryDestination?._id || d.primaryDestination || '',
            additionalDestinations: (d.additionalDestinations || []).map((x) => x?._id || x).filter(Boolean),
            startingPrice: d.startingPrice ?? '',
            groupSize: { min: d.groupSize?.min ?? '', max: d.groupSize?.max ?? '' },
            seo: { ...EMPTY_PACKAGE.seo, ...(d.seo || {}) },
          });
          setSlugTouched(true);
        }
      } catch (err) {
        if (!cancelled) addToast(err.message || 'Failed to load package', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [packageId, isEditing, addToast]);

  const handleSave = async (overrideStatus = null) => {
    const finalStatus = overrideStatus || form.status;
    const msgs = [];
    if (!form.title.trim()) msgs.push('Package title is required.');
    if (!form.primaryDestination) msgs.push('Select a primary destination.');
    if (msgs.length > 0) { setErrors(msgs); setActiveTab('basic'); return; }
    try {
      setSaving(true);
      const payload = {
        ...form,
        slug: slugify(form.slug || form.title),
        status: finalStatus,
        durationDays: Number(form.durationDays) || 1,
        durationNights: Number(form.durationNights) || 0,
        startingPrice: form.startingPrice === '' ? null : Number(form.startingPrice),
        groupSize: { min: form.groupSize.min === '' ? null : Number(form.groupSize.min), max: form.groupSize.max === '' ? null : Number(form.groupSize.max) },
      };
      const res = isEditing ? await api.put(`/packages/${packageId}`, payload) : await api.post('/packages', payload);
      if (res.success) {
        setErrors([]); setIsDirty(false);
        addToast(`Tour package ${isEditing ? 'updated' : 'created'}.`, 'success');
        if (onSaved) onSaved(res.data);
      }
    } catch (err) {
      setErrors(Array.isArray(err.details) ? err.details : [err.message || 'Save failed']);
      addToast(err.message || 'Save failed', 'error');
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
      title={isEditing ? `Edit Package: ${form.title || 'Untitled'}` : 'Create Tour Package'}
      onBack={onBack}
      onSave={() => handleSave()}
      onSaveDraft={() => handleSave('draft')}
      onPublish={() => handleSave('published')}
      saving={saving}
      loading={loading}
      isDirty={isDirty}
      status={form.status}
      extraActions={
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAiOpen(true)}>
            <Sparkles size={14} /> AI Assistant
          </button>
          {isEditing && form.slug && form.status === 'published' ? (
            <a href={`/packages/${form.slug}`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
              <ExternalLink size={14} /> Preview
            </a>
          ) : null}
        </div>
      }
    >
      {errors.length > 0 && (
        <div style={{ marginBottom: '14px', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--danger)', color: 'var(--danger)', fontSize: '13px' }}>
          <ul style={{ margin: 0, paddingLeft: '18px' }}>{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
        </div>
      )}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginBottom: '18px' }}>
        {TABS.map((t) => <button key={t.id} type="button" className={`btn btn-sm ${activeTab === t.id ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab(t.id)}>{t.label}</button>)}
      </div>

      {activeTab === 'basic' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group"><label className="form-label">Title *</label><input className="form-control" value={form.title} onChange={(e) => { updateField('title', e.target.value); if (!slugTouched) updateField('slug', slugify(e.target.value)); }} /></div>
            <div className="form-group"><label className="form-label">Slug *</label><input className="form-control" value={form.slug} onChange={(e) => { setSlugTouched(true); updateField('slug', slugify(e.target.value)); }} /></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div className="form-group"><label className="form-label">Primary Destination *</label><select className="form-control" value={form.primaryDestination} onChange={(e) => updateField('primaryDestination', e.target.value)}><option value="">— Select —</option>{destinations.map((d) => <option key={d._id} value={d._id}>{d.title} [{d.status}]</option>)}</select></div>
            <div className="form-group"><label className="form-label">Category</label><select className="form-control" value={form.category} onChange={(e) => updateField('category', e.target.value)}><option value="">— Select —</option>{categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Trip Style</label><input className="form-control" value={form.tripStyle} onChange={(e) => updateField('tripStyle', e.target.value)} /></div>
          </div>
          <div className="form-group"><label className="form-label">Short Description</label><textarea className="form-control" rows={3} value={form.shortDescription} onChange={(e) => updateField('shortDescription', e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Full Overview</label><RichTextEditor value={form.fullDescription} onChange={(v) => updateField('fullDescription', v)} /></div>
        </div>
      )}

      {activeTab === 'pricing' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
          <div className="form-group"><label className="form-label">Days *</label><input type="number" min="1" className="form-control" value={form.durationDays} onChange={(e) => updateField('durationDays', e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Nights</label><input type="number" min="0" className="form-control" value={form.durationNights} onChange={(e) => updateField('durationNights', e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Starting Price</label><input type="number" min="0" className="form-control" value={form.startingPrice} onChange={(e) => updateField('startingPrice', e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Currency</label><input className="form-control" maxLength={3} value={form.currency} onChange={(e) => updateField('currency', e.target.value.toUpperCase())} /></div>
          <div className="form-group"><label className="form-label">Price Basis</label><select className="form-control" value={form.priceUnit} onChange={(e) => updateField('priceUnit', e.target.value)}><option value="per person">Per Person</option><option value="per group">Per Group</option></select></div>
          <div className="form-group"><label className="form-label">Difficulty</label><select className="form-control" value={form.difficulty} onChange={(e) => updateField('difficulty', e.target.value)}><option value="">Not specified</option><option value="easy">Easy</option><option value="moderate">Moderate</option><option value="challenging">Challenging</option><option value="extreme">Extreme</option></select></div>
          <div className="form-group"><label className="form-label">Group Min</label><input type="number" min="1" className="form-control" value={form.groupSize.min} onChange={(e) => updateField('groupSize', { ...form.groupSize, min: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Group Max</label><input type="number" min="1" className="form-control" value={form.groupSize.max} onChange={(e) => updateField('groupSize', { ...form.groupSize, max: e.target.value })} /></div>
        </div>
      )}

      {activeTab === 'itinerary' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {form.itinerary.map((day, idx) => (
            <div key={idx} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong>Day {day.dayNumber}</strong>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={idx === 0} onClick={() => { const c = [...form.itinerary];[c[idx - 1], c[idx]] = [c[idx], c[idx - 1]]; updateField('itinerary', c.map((d, i) => ({ ...d, dayNumber: i + 1 }))); }}><ArrowUp size={13} /></button>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={idx === form.itinerary.length - 1} onClick={() => { const c = [...form.itinerary];[c[idx + 1], c[idx]] = [c[idx], c[idx + 1]]; updateField('itinerary', c.map((d, i) => ({ ...d, dayNumber: i + 1 }))); }}><ArrowDown size={13} /></button>
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => updateField('itinerary', form.itinerary.filter((_, i) => i !== idx).map((d, i) => ({ ...d, dayNumber: i + 1 })))}><Trash2 size={13} /></button>
                </div>
              </div>
              <input className="form-control" placeholder="Day title" value={day.title} onChange={(e) => updateField('itinerary', form.itinerary.map((d, i) => (i === idx ? { ...d, title: e.target.value } : d)))} />
              <textarea className="form-control" rows={2} placeholder="Description" value={day.description} onChange={(e) => updateField('itinerary', form.itinerary.map((d, i) => (i === idx ? { ...d, description: e.target.value } : d)))} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input className="form-control" placeholder="Meals" value={day.meals || ''} onChange={(e) => updateField('itinerary', form.itinerary.map((d, i) => (i === idx ? { ...d, meals: e.target.value } : d)))} />
                <input className="form-control" placeholder="Accommodation" value={day.accommodation || ''} onChange={(e) => updateField('itinerary', form.itinerary.map((d, i) => (i === idx ? { ...d, accommodation: e.target.value } : d)))} />
              </div>
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={() => updateField('itinerary', [...form.itinerary, { dayNumber: form.itinerary.length + 1, title: '', description: '', meals: '', accommodation: '' }])}><Plus size={14} /> Add Day</button>
        </div>
      )}

      {activeTab === 'details' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <h4>Inclusions</h4>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}><input className="form-control" value={newInc} onChange={(e) => setNewInc(e.target.value)} /><button type="button" className="btn btn-secondary btn-sm" onClick={() => { if (newInc.trim()) { updateField('inclusions', [...form.inclusions, newInc.trim()]); setNewInc(''); } }}>Add</button></div>
            {form.inclusions.map((x, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}><span>{x}</span><button type="button" className="btn btn-outline-danger btn-sm" onClick={() => updateField('inclusions', form.inclusions.filter((_, idx) => idx !== i))}><Trash2 size={12} /></button></div>)}
          </div>
          <div>
            <h4>Exclusions</h4>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}><input className="form-control" value={newExc} onChange={(e) => setNewExc(e.target.value)} /><button type="button" className="btn btn-secondary btn-sm" onClick={() => { if (newExc.trim()) { updateField('exclusions', [...form.exclusions, newExc.trim()]); setNewExc(''); } }}>Add</button></div>
            {form.exclusions.map((x, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}><span>{x}</span><button type="button" className="btn btn-outline-danger btn-sm" onClick={() => updateField('exclusions', form.exclusions.filter((_, idx) => idx !== i))}><Trash2 size={12} /></button></div>)}
          </div>
        </div>
      )}

      {activeTab === 'gallery' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {form.featuredImage ? <img src={form.featuredImage} alt="" style={{ width: '140px', height: '90px', objectFit: 'cover', borderRadius: '8px' }} /> : <ImageIcon size={24} />}
            <button type="button" className="btn btn-secondary" onClick={() => setMediaModalMode('featured')}>Choose Cover</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMediaModalMode('gallery')}><Plus size={14} /> Add Photo</button>
          </div>
          {form.gallery.map((g, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr auto', gap: '8px', alignItems: 'center', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px' }}>
              <img src={g.url} alt="" style={{ width: '80px', height: '54px', objectFit: 'cover', borderRadius: '6px' }} />
              <input className="form-control" placeholder="Caption" value={g.caption || ''} onChange={(e) => updateField('gallery', form.gallery.map((x, i) => (i === idx ? { ...x, caption: e.target.value } : x)))} />
              <input className="form-control" placeholder="Alt text" value={g.altText || ''} onChange={(e) => updateField('gallery', form.gallery.map((x, i) => (i === idx ? { ...x, altText: e.target.value } : x)))} />
              <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => updateField('gallery', form.gallery.filter((_, i) => i !== idx))}><Trash2 size={13} /></button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'reviews' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {form.reviews.map((r, idx) => (
            <div key={idx} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px auto', gap: '8px' }}>
                <input className="form-control" placeholder="Traveler Name" value={r.travelerName || ''} onChange={(e) => updateField('reviews', form.reviews.map((x, i) => (i === idx ? { ...x, travelerName: e.target.value } : x)))} />
                <select className="form-control" value={r.rating || 5} onChange={(e) => updateField('reviews', form.reviews.map((x, i) => (i === idx ? { ...x, rating: Number(e.target.value) } : x)))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</select>
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => updateField('reviews', form.reviews.filter((_, i) => i !== idx))}><Trash2 size={13} /></button>
              </div>
              <textarea className="form-control" rows={2} placeholder="Quote" value={r.quote || ''} onChange={(e) => updateField('reviews', form.reviews.map((x, i) => (i === idx ? { ...x, quote: e.target.value } : x)))} />
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={() => updateField('reviews', [...form.reviews, { travelerName: '', quote: '', rating: 5 }])}><Plus size={14} /> Add Review</button>
        </div>
      )}

      {activeTab === 'faqs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {form.faqs.map((q, idx) => (
            <div key={idx} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input className="form-control" placeholder="Question" value={q.question || ''} onChange={(e) => updateField('faqs', form.faqs.map((x, i) => (i === idx ? { ...x, question: e.target.value } : x)))} />
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => updateField('faqs', form.faqs.filter((_, i) => i !== idx))}><Trash2 size={13} /></button>
              </div>
              <textarea className="form-control" rows={2} placeholder="Answer" value={q.answer || ''} onChange={(e) => updateField('faqs', form.faqs.map((x, i) => (i === idx ? { ...x, answer: e.target.value } : x)))} />
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={() => updateField('faqs', [...form.faqs, { question: '', answer: '', order: form.faqs.length + 1 }])}><Plus size={14} /> Add FAQ</button>
        </div>
      )}

      {activeTab === 'seo' && <SEOPanel seo={form.seo} onChange={(s) => updateField('seo', s)} fallbackTitle={form.title} fallbackDescription={form.shortDescription} />}
      {activeTab === 'publishing' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={form.status} onChange={(e) => updateField('status', e.target.value)}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></div>
          <div className="form-group"><label className="form-label">CTA Label</label><input className="form-control" value={form.enquiryCtaLabel} onChange={(e) => updateField('enquiryCtaLabel', e.target.value)} /></div>
        </div>
      )}

      {mediaModalMode && <MediaPickerModal isOpen={Boolean(mediaModalMode)} onClose={() => setMediaModalMode(null)} onSelect={handleMediaSelect} />}
      <ContextualAiAssistant
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        moduleKey="package"
        moduleLabel="Tour Package"
        currentFields={{
          ...form,
          destinationName: destinations.find((d) => d._id === form.primaryDestination)?.title || '',
        }}
        imageUrl={form.featuredImage}
        quickActions={[
          { label: 'Title & Overview', prompt: 'Suggest a clear tour package title, shortDescription, and fullDescription HTML based on the selected destination and duration.' },
          { label: 'Day-by-Day Itinerary', prompt: 'Generate a structured day-by-day itinerary array matching durationDays with dayNumber, title, description, meals, and accommodation.' },
          { label: 'Inclusions & Exclusions', prompt: 'Suggest realistic inclusions and exclusions string arrays for this tour package without inventing prices.' },
          { label: 'Highlights & FAQs', prompt: 'Generate 4 highlights ({title, description}) and 4 FAQs ({question, answer}) grounded in the trip details.' },
          { label: 'Generate SEO', prompt: 'Generate concise SEO title (<=60 chars) and metaDescription (<=155 chars) for this tour package.' },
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

