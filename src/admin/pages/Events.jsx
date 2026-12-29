import { useCallback, useEffect, useState } from 'react';
import { fetchEvents, saveEvent, deleteEvent, uploadEventImage, EVENT_STATUSES } from '../services/admin';
import { useToast } from '../../lib/context/ToastContext';
import PageLoader from '../../lib/components/PageLoader';
import ConfirmDialog from '../../lib/components/ConfirmDialog';
import { AdminErrorState } from '../components/States';
import { formatAccra } from '../../lib/format';

const STATUS_LABEL = { draft: 'Draft', published: 'Published', completed: 'Completed', cancelled: 'Cancelled' };
const EMPTY = { title: '', description: '', starts_at: '', ends_at: '', venue: '', registration_url: '', cover_url: '', status: 'draft', is_featured: false };

// The date inputs work in local time; the database stores an exact instant.
const toInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromInput = (value) => (value ? new Date(value).toISOString() : null);

export default function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadErrorMessage, setLoadErrorMessage] = useState(null);
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setLoadError(false); setLoadErrorMessage(null);
    try { setEvents(await fetchEvents()); } catch (err) { setLoadError(true); setLoadErrorMessage(err?.message || 'Events could not be loaded.'); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openNew = () => { setErrors({}); setEditing({ ...EMPTY }); };
  const openEdit = (e) => {
    setErrors({});
    setEditing({ ...EMPTY, ...e, starts_at: toInput(e.starts_at), ends_at: toInput(e.ends_at), description: e.description || '', venue: e.venue || '', registration_url: e.registration_url || '', cover_url: e.cover_url || '' });
  };
  const set = (patch) => setEditing((cur) => ({ ...cur, ...patch }));

  function validate(e) {
    const next = {};
    if (!e.title.trim()) next.title = 'Give the event a title.';
    if (!e.starts_at) next.starts_at = 'Choose when it starts.';
    if (e.ends_at && e.starts_at && new Date(e.ends_at) < new Date(e.starts_at)) next.ends_at = 'The end time is before the start.';
    if (e.registration_url && !/^https?:\/\//i.test(e.registration_url.trim())) next.registration_url = 'Use a full link that starts with https://';
    return next;
  }

  async function handleUpload(file) {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadEventImage(file, editing.id || 'new');
      set({ cover_url: url });
    } catch (err) {
      showToast(err.message || 'The image could not be uploaded.', 'error');
    } finally { setUploading(false); }
  }

  async function handleSave(ev) {
    ev.preventDefault();
    const found = validate(editing);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const payload = {
        title: editing.title.trim(), description: editing.description.trim() || null,
        starts_at: fromInput(editing.starts_at), ends_at: fromInput(editing.ends_at),
        venue: editing.venue.trim() || null, registration_url: editing.registration_url.trim() || null,
        cover_url: editing.cover_url || null, status: editing.status, is_featured: !!editing.is_featured,
      };
      await saveEvent(payload, editing.id);
      showToast(editing.id ? 'Event updated' : 'Event created');
      setEditing(null);
      load();
    } catch (err) {
      showToast(err.message || 'The event could not be saved.', 'error');
    } finally { setSaving(false); }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try { await deleteEvent(deleteTarget.id); showToast('Event deleted'); setDeleteTarget(null); load(); }
    catch (err) { showToast(err.message || 'The event could not be deleted.', 'error'); }
  }

  async function quickStatus(e, status) {
    try { await saveEvent({ status }, e.id); load(); } catch (err) { showToast(err.message || 'Could not change the status.', 'error'); }
  }

  if (loading) return <PageLoader />;
  if (loadError) return (
    <div className="page page-shell">
      <AdminErrorState message={loadErrorMessage || 'Events could not be loaded.'} onRetry={load} />
    </div>
  );

  return (
    <div className="page page-shell">
      <div className="page-header">
        <div><h1>Events</h1><p className="page-sub">Publish what is happening at the cafe. Only published events appear on the website.</p></div>
        <button type="button" className="btn btn-primary" onClick={openNew}>Add event</button>
      </div>

      {events.length === 0 ? (
        <div className="card" style={{ padding: 32, textAlign: 'center' }}>
          <h2 style={{ marginTop: 0 }}>No events yet</h2>
          <p>Add your first event, then publish it when it is ready.</p>
        </div>
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>Event</th><th>When</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td data-label="Event"><strong>{e.title}</strong>{e.is_featured && <span className="pill" style={{ marginLeft: 8 }}>Featured</span>}</td>
                  <td data-label="When">{formatAccra(e.starts_at, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</td>
                  <td data-label="Status"><span className={`pill ${e.status === 'cancelled' ? 'cancelled' : ''}`}>{STATUS_LABEL[e.status]}</span></td>
                  <td data-label="Actions" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <button className="btn btn-sm btn-outline" onClick={() => openEdit(e)}>Edit</button>
                    {e.status === 'draft' && <button className="btn btn-sm btn-outline" onClick={() => quickStatus(e, 'published')}>Publish</button>}
                    {e.status === 'published' && <button className="btn btn-sm btn-outline" onClick={() => quickStatus(e, 'draft')}>Unpublish</button>}
                    {e.status === 'published' && <button className="btn btn-sm btn-outline" onClick={() => quickStatus(e, 'completed')}>Mark completed</button>}
                    <button className="btn btn-sm btn-outline" onClick={() => setDeleteTarget(e)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="modal-overlay" onClick={() => setEditing(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Event details" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: 16 }}>{editing.id ? 'Edit event' : 'New event'}</h3>
            <form onSubmit={handleSave} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div><label htmlFor="ev-title">Title</label>
                <input id="ev-title" className="field-input" value={editing.title} onChange={(e) => set({ title: e.target.value })} aria-invalid={!!errors.title} />
                {errors.title && <p className="form-error" role="alert">{errors.title}</p>}</div>
              <div><label htmlFor="ev-desc">Description</label>
                <textarea id="ev-desc" className="field-input" rows={4} value={editing.description} onChange={(e) => set({ description: e.target.value })} /></div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                <div><label htmlFor="ev-start">Starts</label>
                  <input id="ev-start" type="datetime-local" className="field-input" value={editing.starts_at} onChange={(e) => set({ starts_at: e.target.value })} />
                  {errors.starts_at && <p className="form-error" role="alert">{errors.starts_at}</p>}</div>
                <div><label htmlFor="ev-end">Ends (optional)</label>
                  <input id="ev-end" type="datetime-local" className="field-input" value={editing.ends_at} onChange={(e) => set({ ends_at: e.target.value })} />
                  {errors.ends_at && <p className="form-error" role="alert">{errors.ends_at}</p>}</div>
              </div>
              <div><label htmlFor="ev-venue">Venue (optional)</label>
                <input id="ev-venue" className="field-input" value={editing.venue} onChange={(e) => set({ venue: e.target.value })} /></div>
              <div><label htmlFor="ev-link">Booking or registration link (optional)</label>
                <input id="ev-link" className="field-input" inputMode="url" placeholder="https://" value={editing.registration_url} onChange={(e) => set({ registration_url: e.target.value })} />
                {errors.registration_url && <p className="form-error" role="alert">{errors.registration_url}</p>}</div>
              <div><label htmlFor="ev-cover">Poster or cover image (JPG, PNG or WEBP, up to 5 MB)</label>
                <input id="ev-cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handleUpload(e.target.files[0])} />
                {uploading && <p>Uploading...</p>}
                {editing.cover_url && <img src={editing.cover_url} alt="Cover preview" style={{ marginTop: 8, maxWidth: 220, borderRadius: 12 }} />}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
                <div><label htmlFor="ev-status">Status</label>
                  <select id="ev-status" className="field-input" value={editing.status} onChange={(e) => set({ status: e.target.value })}>
                    {EVENT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </select></div>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', minHeight: 44 }}>
                  <input type="checkbox" checked={editing.is_featured} onChange={(e) => set({ is_featured: e.target.checked })} /> Feature this event
                </label>
              </div>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || uploading}>{saving ? 'Saving...' : 'Save event'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget} title="Delete event?"
        message={`Delete ${deleteTarget?.title || 'this event'}? This cannot be undone.`}
        confirmLabel="Delete" cancelLabel="Keep"
        onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
