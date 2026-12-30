import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchOrders, updateOrderStatus, cancelOrder, setRider, fetchRiders, STATUS_LABELS, ORDER_STATUSES } from '../services/admin';
import { formatMoney, minutesAgo } from '../../lib/format';
import { useToast } from '../../lib/context/ToastContext';
import { supabase } from '../../lib/supabase';
import ConfirmDialog from '../../lib/components/ConfirmDialog';
import { AdminErrorState } from '../components/States';
import OrderDrawer from '../components/OrderDrawer';
import Icon from '../components/Icon';

const COLUMNS = ['received', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'];
const NEXT_STATUS = {
  received: 'confirmed', confirmed: 'preparing', preparing: 'ready',
  ready: 'out_for_delivery', out_for_delivery: 'delivered', delivered: 'completed',
  completed: null, cancelled: null,
};
const SOUND_MUTE_KEY = 'pistachio:orders:mute';

function tone({ frequency = 880, duration = 160, type = 'sine', volume = 0.12 }) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + duration / 1000);
    ctx.close().catch(() => {});
  } catch { /* best-effort only */ }
}
function playNewOrderSound(muted) {
  if (muted) return;
  tone({ frequency: 987.77, duration: 150 });
  setTimeout(() => tone({ frequency: 1318.51, duration: 220 }), 120);
}

function SkeletonOrders() {
  return (
    <div className="page page-shell">
      <div className="page-header"><h1>Orders</h1><p className="page-sub">Manage orders and delivery</p></div>
      <div className="filters" style={{ marginBottom: 24 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          Status <select style={{ padding: '4px 8px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff' }}>
            {[...Array(6)].map((_, i) => <option key={i} value={i}>&mdash;</option>)}
          </select>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          Search <input style={{ padding: '4px 8px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff' }} />
        </label>
      </div>
      <div className="orders-tabs" style={{ marginBottom: 12, borderBottom: '1px solid var(--color-border)', overflowX: 'auto' }}>
        <div style={{ display: 'flex', gap: 0, padding: '10px 0 8px' }}>
          <button style={{ padding: '10px 16px', border: 'none', background: 'transparent', fontSize: '0.9rem', cursor: 'pointer', fontWeight: 600, color: 'var(--color-text-muted)' }}>Board</button>
          <button style={{ padding: '10px 16px', border: 'none', background: 'transparent', fontSize: '0.9rem', cursor: 'pointer', fontWeight: 600, color: 'var(--color-text-muted)' }}>History</button>
        </div>
      </div>
      <div className="kanban-board">
        {COLUMNS.map((key) => (
          <div key={key} className="kanban-col">
            <div className="kanban-head">
              <span style={{ fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>&mdash;</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--color-text-muted)' }}>&mdash;</span>
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[...Array(4)].map((_, i) => (
                <div key={i} className="order-card sk-pulse" style={{ height: 150, marginBottom: 8 }}>
                  <div className="sk-line short" style={{ marginBottom: 10 }} />
                  <div className="sk-line med" style={{ marginBottom: 6 }} />
                  <div className="sk-line short" />
                </div>
              ))}
              <div className="col-empty sk-pulse" style={{ height: 40 }} />
            </div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 24, borderTop: '1px solid var(--color-border)', paddingTop: 16 }}>
        <h2 style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>History</h2>
        <div className="data-table-wrap loading">
          <table className="data-table">
            <thead>
              <tr>
                {[...Array(8)].map((_, i) => <th key={i}><div className="sk-line med" style={{ height: 14 }} /></th>)}
              </tr>
            </thead>
            <tbody>
              {[...Array(5)].map((_, r) => (
                <tr key={r} className="sk-table-row">
                  <td className="sk-table-cell short" />
                  <td className="sk-table-cell med" />
                  <td className="sk-table-cell short" />
                  <td className="sk-table-cell short" />
                  <td className="sk-table-cell short" />
                  <td className="sk-table-cell short" />
                  <td className="sk-table-cell short" />
                  <td className="sk-table-cell short" />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function Orders() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [muted, setMuted] = useState(localStorage.getItem(SOUND_MUTE_KEY) === '1');
  const [flashing, setFlashing] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [drawer, setDrawer] = useState({ open: false, id: null });
  const [selected, setSelected] = useState(new Set());
  const [saving, setSaving] = useState(false);
  const channelRef = useRef(null);
  const badgeRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true); setLoadError(false);
    try {
      const rows = await fetchOrders();
      setOrders(rows);
    } catch { setLoadError(true); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    muted ? localStorage.setItem(SOUND_MUTE_KEY, '1') : localStorage.removeItem(SOUND_MUTE_KEY);
  }, [muted]);

  useEffect(() => {
    if (!supabase) return;
    const channel = supabase.channel('orders-board');
    const handleInsert = (payload) => {
      const order = payload.new;
      if (orders.some((o) => o.id === order.id)) return;
      setOrders((cur) => [order, ...cur]);
      playNewOrderSound(muted);
      showToast(`New paid order ${order.order_code}`);
      setFlashing(true);
      if (badgeRef.current) badgeRef.current.classList.add('flash');
      setTimeout(() => { badgeRef.current?.classList.remove('flash'); setFlashing(false); }, 1500);
    };
    const handleUpdate = (payload) => {
      const order = payload.new;
      setOrders((cur) => cur.map((o) => (o.id === order.id ? order : o)));
    };
    channel
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, handleInsert)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, handleUpdate)
      .subscribe();
    channelRef.current = channel;
    return () => supabase.removeChannel(channel);
  }, [muted, orders.length, showToast]);

  const toggleSelect = (id) => {
    setSelected((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const selectAll = (checked) => {
    const ids = new Set(filtered.map((o) => o.id));
    setSelected(checked ? ids : new Set());
  };
  const isSelected = (id) => selected.has(id);

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    const term = search.toLowerCase().trim();
    if (term && ![o.order_code, o.customer_name, o.phone].some((v) => String(v || '').toLowerCase().includes(term))) return false;
    return true;
  });

  const activeOrders = filtered.filter((o) => o.status !== 'completed' && o.status !== 'cancelled' && o.status !== 'delivered');
  const historyOrders = filtered.filter((o) => o.status === 'completed' || o.status === 'cancelled' || o.status === 'delivered');

  const advance = async (order) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    try {
      await updateOrderStatus(order.id, next, `Moved to ${STATUS_LABELS[next]}`);
      showToast(`Order ${order.order_code} \u2192 ${STATUS_LABELS[next]}`);
    } catch (err) {
      showToast(err?.message || 'Could not update order.', 'error');
    }
  };

  const bulkAdvance = async () => {
    const ids = [...selected];
    if (ids.length === 0) return;
    setSaving(true);
    try {
      await Promise.all(ids.map((id) => {
        const order = orders.find((o) => o.id === id);
        const next = order && NEXT_STATUS[order.status];
        return next ? updateOrderStatus(id, next, `Bulk moved to ${STATUS_LABELS[next]}`) : Promise.resolve();
      }));
      showToast(`${ids.length} order${ids.length > 1 ? 's' : ''} moved ahead`);
      setSelected(new Set());
      load();
    } catch (err) {
      showToast(err?.message || 'Could not update orders.', 'error');
    } finally { setSaving(false); }
  };

  const bulkCancel = async () => {
    const ids = [...selected];
    if (ids.length === 0 || !window.confirm(`Cancel ${ids.length} selected orders?`)) return;
    setSaving(true);
    try {
      await Promise.all(ids.map((id) => cancelOrder(id, 'Bulk cancelled from orders board.')));
      showToast(`${ids.length} order${ids.length > 1 ? 's' : ''} cancelled`);
      setSelected(new Set());
      load();
    } catch (err) {
      showToast(err?.message || 'Could not cancel orders.', 'error');
    } finally { setSaving(false); }
  };

  const handleCancel = async () => {
    if (!confirm) return;
    try {
      await cancelOrder(confirm.id, 'Cancelled from orders board.');
      showToast(`Order ${confirm.order_code} cancelled`);
    } catch (err) {
      showToast(err?.message || 'Could not cancel order.', 'error');
    }
    setConfirm(null);
  };

  const openDrawer = (id) => setDrawer({ open: true, id });

  if (loading) return <SkeletonOrders />;
  if (loadError) return (
    <div className="page page-shell">
      <div className="page-header"><h1>Orders</h1><p className="page-sub">Manage orders and delivery</p></div>
      <AdminErrorState message="Could not load orders." onRetry={load} />
    </div>
  );

  const hasSelection = selected.size > 0;

  return (
    <div className="page page-shell">
      <div className="page-header">
        <div><h1>Orders</h1><p className="page-sub">Manage orders and delivery</p></div>
        <div className="page-header-actions">
          <button className="btn btn-outline btn-sm" onClick={() => setMuted((m) => !m)}>{muted ? 'Unmute' : 'Mute'} sound</button>
          <span ref={badgeRef} className={flashing ? 'new-order-badge flash-badge' : 'new-order-badge'} title="New paid orders">{orders.filter((o) => o.payment_status === 'paid').length}</span>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirm} title="Cancel order?" message={`Cancel ${confirm?.order_code || "this order"}? This cannot be undone.`}
        confirmLabel="Cancel order" cancelLabel="Keep" onConfirm={handleCancel} onCancel={() => setConfirm(null)} />
      <OrderDrawer open={drawer.open} onClose={() => setDrawer({ open: false, id: null })} orderId={drawer.id} />

      {hasSelection && (
        <div className="bulk-bar">
          <span className="bulk-count">{selected.size} order{selected.size > 1 ? 's' : ''} selected</span>
          <div className="bulk-actions">
            <button className="btn btn-outline btn-sm" onClick={() => selectAll(false)}>Clear selection</button>
            <button className="btn btn-primary btn-sm" onClick={bulkAdvance} disabled={saving || activeOrders.filter((o) => selected.has(o.id)).length === 0}>Advance selected</button>
            <button className="btn btn-danger btn-sm" onClick={bulkCancel} disabled={saving}>Cancel selected</button>
          </div>
        </div>
      )}

      <div className="filters">
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={(e) => selectAll(e.target.checked)} />
          <span style={{ marginLeft: 6 }}>{selected.size === filtered.length && filtered.length > 0 ? 'Select none' : 'Select all visible'}</span>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          Status <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '4px 8px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff' }}>
            <option value="all">All statuses</option>
            {COLUMNS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
          Search <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order, customer, phone" style={{ padding: '4px 8px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', background: '#fff' }} />
        </label>
      </div>

      <div className="orders-tabs" style={{ marginBottom: 12, borderBottom: '1px solid var(--color-border)', overflowX: 'auto' }}>
        <div style={{ display: 'flex', gap: 0, padding: '10px 0 8px' }}>
          <button onClick={() => setDrawer({ open: false, id: null })} style={{ padding: '10px 16px', border: 'none', background: 'transparent', fontSize: '0.9rem', cursor: 'pointer', fontWeight: 600, color: 'var(--color-text-muted)' }}>Board</button>
          <button onClick={() => setDrawer({ open: false, id: null })} style={{ padding: '10px 16px', border: 'none', background: 'transparent', fontSize: '0.9rem', cursor: 'pointer', fontWeight: 600, color: 'var(--color-text-muted)' }}>History</button>
        </div>
      </div>

      <div className="kanban-board">
        {COLUMNS.map((key) => {
          const colOrders = activeOrders.filter((o) => o.status === key);
          return (
            <div key={key} className="kanban-col">
              <div className="kanban-head">
                <span style={{ fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>{STATUS_LABELS[key]}</span>
                <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--color-text-muted)' }}>{colOrders.length}</span>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {colOrders.map((order) => (
                  <div key={order.id} className={`order-card${isSelected(order.id) ? ' selected' : ''}`} onClick={(e) => { e.stopPropagation(); toggleSelect(order.id); }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                      <input type="checkbox" checked={isSelected(order.id)} onChange={() => toggleSelect(order.id)} style={{ width: 18, height: 18 }} />
                      <span className="order-code">{order.order_code}</span>
                      <span className="pill" style={{ background: order.payment_status === 'paid' ? '#E8F0E4' : '#F1ECE9', color: order.payment_status === 'paid' ? 'var(--color-success)' : '#6B5F5A' }}>{order.payment_status === 'paid' ? 'Paid' : 'Pending'}</span>
                    </div>
                    <div className="order-card-customer">{order.customer_name}</div>
                    <div className="order-card-items">
                      {(order.order_items || []).map((it) => `${it.qty != null ? it.qty : it.quantity} \u00d7 ${it.name || it.dish_name}`).join(', ') || '\u2014'}
                    </div>
                    <div className="order-card-meta">
                      <span className="order-card-total">{formatMoney(order.total)}</span>
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', border: '1px solid var(--color-border)', padding: '2px 8px', borderRadius: '100px' }}>{order.fulfilment === 'delivery' ? 'Delivery' : 'Pickup'}</span>
                      <span className={minutesAgo(order.created_at) > 30 ? 'age age-critical' : minutesAgo(order.created_at) > 15 ? 'age age-warn' : 'age'}>{minutesAgo(order.created_at)}m</span>
                    </div>
                    <div className="order-card-actions">
                      {order.status !== 'completed' && order.status !== 'cancelled' && (
                        <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); advance(order); }} disabled={order.status === 'cancelled'}>Advance to {(STATUS_LABELS[NEXT_STATUS[order.status]] || '').toLowerCase()}</button>
                      )}
                      {order.status !== 'completed' && order.status !== 'cancelled' && (
                        <button className="btn btn-outline btn-sm" onClick={(e) => { e.stopPropagation(); setConfirm(order); }}>Cancel</button>
                      )}
                    </div>
                  </div>
                ))}
                {colOrders.length === 0 && <div className="col-empty">&mdash;</div>}
              </div>
            </div>
          );
        })}
      </div>
      {activeOrders.length === 0 && (
        <div className="empty-warm">
          <div className="empty-icon"><Icon name="orders" size="32" /></div>
          <h3>No active orders right now</h3>
          <p>Everything that came in today has been handed off. New paid orders will appear here as they come in.</p>
        </div>
      )}

      <div style={{ marginTop: 24, borderTop: '1px solid var(--color-border)', paddingTop: 16 }}>
        <h2 style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>History</h2>
        <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            From <input type="date" style={{ padding: 4 }} />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            To <input type="date" style={{ padding: 4 }} />
          </label>
        </div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Phone</th><th>Items</th><th>Total</th><th>Status</th><th>Placed</th><th>Actions</th></tr></thead>
            <tbody>
              {historyOrders.map((o) => (
                <tr key={o.id} className={isSelected(o.id) ? 'selected' : ''} onClick={(e) => { if (e.target.tagName !== 'BUTTON') toggleSelect(o.id); }}>
                  <td className="cell-primary" data-label="Order">{o.order_code}</td>
                  <td data-label="Customer">{o.customer_name}</td>
                  <td data-label="Phone">{o.phone}</td>
                  <td className="cell-muted" data-label="Items" style={{ fontSize: 0.85 }}>{(o.order_items || []).map((i) => `${i.qty != null ? i.qty : i.quantity}\u00d7`).join(' ')}</td>
                  <td data-label="Total">{formatMoney(o.total)}</td>
                  <td data-label="Status"><span className={`pill ${o.status}`}>{STATUS_LABELS[o.status] || o.status}</span></td>
                  <td className="cell-muted" data-label="Placed">{new Date(o.created_at).toLocaleString()}</td>
                  <td className="table-actions" data-label="Actions">
                    <button className="btn btn-sm btn-outline" onClick={() => openDrawer(o.id)}>Open</button>
                  </td>
                </tr>
              ))}
              {historyOrders.length === 0 && (
                <tr><td colSpan={8}><div className="empty-warm" style={{ margin: 0, padding: 30, border: 0, background: 'none' }}>
                  <div className="empty-icon" style={{ width: 40, height: 40, fontSize: 24 }}><Icon name="report" size="20" /></div>
                  <h3 style={{ fontSize: '0.95rem' }}>No history yet</h3>
                  <p style={{ fontSize: '0.85rem', margin: 0 }}>Completed and cancelled orders will show here.</p>
                </div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
