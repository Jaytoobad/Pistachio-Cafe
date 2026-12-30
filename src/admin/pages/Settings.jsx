import { useCallback, useEffect, useState } from 'react';
import { fetchSettings, updateSettings } from '../services/admin';
import { formatMoney } from '../../lib/format';
import { useToast } from '../../lib/context/ToastContext';
import PageLoader from '../../lib/components/PageLoader';
import { AdminErrorState } from '../components/States';
import Icon from '../components/Icon';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const dayHours = (settings, day) => ({ open: '08:00', close: ['saturday', 'sunday'].includes(day) ? '00:00' : '23:00', closed: false, ...settings?.hours?.[day] });

export default function Settings() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    try { setSettings(await fetchSettings()); setDirty(false); }
    catch { setError(true); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleHourChange = (day, field, value) => {
    setSettings((cur) => ({ ...cur, hours: { ...cur.hours, [day]: { ...dayHours(cur, day), [field]: value } } }));
    setDirty(true);
  };

  const quickFields = [
    { key: 'accepting_orders', label: 'Accepting online orders', type: 'checkbox' },
    { key: 'busy_minutes', label: 'Busy minutes (added to ETA)', type: 'number' },
    { key: 'is_open', label: 'Open / closed override', type: 'checkbox' },
  ];

  const generalFields = [
    { key: 'delivery_enabled', label: 'Delivery enabled', type: 'checkbox' },
    { key: 'delivery_fee', label: 'Delivery fee', type: 'number', prefix: 'GH\u20b5' },
    { key: 'minimum_order', label: 'Minimum order', type: 'number', prefix: 'GH\u20b5' },
    { key: 'promo_banner', label: 'Announcement text', type: 'text' },
    { key: 'contact_phone', label: 'Contact phone', type: 'text' },
    { key: 'address', label: 'Address', type: 'text' },
    { key: 'cafe_name', label: 'Caf\u00e9 name', type: 'text' },
  ];

  async function handleSave(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const payload = {};
      [...quickFields, ...generalFields].forEach((f) => {
        const v = settings[f.key];
        if (f.type === 'checkbox') payload[f.key] = v === true;
        else if (f.type === 'number') payload[f.key] = v == null || v === '' ? '' : Number(v);
        else payload[f.key] = v == null ? '' : v;
      });
      payload.hours = Object.fromEntries(DAYS.map((day) => [day, dayHours(settings, day)]));
      await updateSettings(payload);
      showToast('Settings saved');
      setDirty(false);
    } catch (err) { showToast(err?.message || 'Could not save settings.', 'error'); } finally { setSaving(false); }
  }

  if (loading) return <PageLoader />;
  if (error || !settings) return (
    <div className="page page-shell"><div className="page-header"><h1>Settings</h1></div>
      <AdminErrorState message="Could not load settings." onRetry={load} /></div>
  );

  return (
    <div className="page page-shell">
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p className="page-sub">Shop settings and trading controls</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving || !dirty}>{saving ? 'Saving\u2026' : 'Save changes'}</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: 20 }}>
        <div>
          <h3 style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>Quick controls</h3>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {quickFields.map((f) => (
              <div key={f.key} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-ink)' }}>{f.label}</label>
                {f.type === 'checkbox' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="checkbox" checked={settings[f.key] === true} onChange={(e) => { setSettings({ ...settings, [f.key]: e.target.checked }); setDirty(true); }} />
                  </div>
                ) : (
                  <input type="number" value={settings[f.key] == null ? '' : settings[f.key]} onChange={(e) => { setSettings({ ...settings, [f.key]: e.target.value }); setDirty(true); }} className="field-input" />
                )}
              </div>
            ))}
          </form>
        </div>
        <div>
          <h3 style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>General settings</h3>
          <form onSubmit={handleSave} style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 14 }}>
            {generalFields.map((f) => (
              <div key={f.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label>{f.label}</label>
                {f.type === 'checkbox' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input type="checkbox" checked={settings[f.key] === true} onChange={(e) => { setSettings({ ...settings, [f.key]: e.target.checked }); setDirty(true); }} />
                  </div>
                ) : f.type === 'number' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span>{f.prefix}</span><input type="number" value={settings[f.key] == null ? '' : settings[f.key]} onChange={(e) => { setSettings({ ...settings, [f.key]: e.target.value }); setDirty(true); }} style={{ flex: 1, padding: '8px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)' }} /></div>
                ) : (
                  <input type={f.type} value={settings[f.key] || ''} onChange={(e) => { setSettings({ ...settings, [f.key]: e.target.value }); setDirty(true); }} className="field-input" />
                )}
              </div>
            ))}
        </form>
      </div>
      </div>

      <h3 style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>Opening hours</h3>
        <p className="page-sub" style={{ marginBottom: 'var(--space-4)' }}>Set when the cafe is open each day. Closed days are hidden from the storefront.</p>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
        {DAYS.map((day) => { const h = dayHours(settings, day); return (
          <div key={day} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
            <label style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--color-ink)', margin: 0, textTransform: 'capitalize' }}>{day}</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <input type="checkbox" checked={h.closed === true} onChange={(e) => { handleHourChange(day, 'closed', e.target.checked); }} style={{ width: 'var(--tap-min)', height: 'var(--tap-min)' }} />
              <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{h.closed === true ? 'Closed' : 'Open'}</span>
            </div>
            {!h.closed && (
              <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Opens</label>
                  <input type="time" value={h.open} onChange={(e) => handleHourChange(day, 'open', e.target.value)} className="field-input" style={{ minHeight: 'var(--tap-min)' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                  <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Closes</label>
                  <input type="time" value={h.close} onChange={(e) => handleHourChange(day, 'close', e.target.value)} className="field-input" style={{ minHeight: 'var(--tap-min)' }} />
                </div>
              </div>
            )}
          </div>
        ); })}
        <div style={{ marginTop: 'var(--space-3)', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          Hours are saved together with the other settings.
        </div>
      </form>

      {dirty && <p className="empty-state" style={{ color: 'var(--color-accent)' }}>Unsaved changes.</p>}
    </div>
  );
}

