import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchOrders, updateOrderStatus, fetchDishes, setDishAvailable, STATUS_LABELS } from '../services/admin';
import { formatMoney, isTodayAccra, minutesAgo } from '../../lib/format';
import { useToast } from '../../lib/context/ToastContext';
import { AdminSkeletonCards, AdminSkeletonText } from '../components/Skeletons';
import { AdminErrorState } from '../components/States';
import Icon from '../components/Icon';
import { useCountUp } from '../hooks';

// What the next tap does, in words a busy cashier understands.
const ACTIONS = {
  received: { to: 'confirmed', label: 'Confirm' },
  confirmed: { to: 'preparing', label: 'Start preparing' },
  preparing: { to: 'ready', label: 'Mark ready' },
  ready: { to: 'out_for_delivery', label: 'Send out', pickupTo: 'completed', pickupLabel: 'Handed over' },
  out_for_delivery: { to: 'delivered', label: 'Delivered' },
  delivered: { to: 'completed', label: 'Close order' },
};

const COLUMNS = [
  { key: 'new', title: 'New', hint: 'Waiting for you', statuses: ['received', 'confirmed'] },
  { key: 'kitchen', title: 'In the kitchen', hint: 'Being made', statuses: ['preparing'] },
  { key: 'out', title: 'Ready and out', hint: 'Pickup or on the road', statuses: ['ready', 'out_for_delivery', 'delivered'] },
  { key: 'done', title: 'Done today', hint: 'Finished', statuses: ['completed'] },
];

const greeting = () => {
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Africa/Accra', hour: '2-digit', hour12: false }));
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

function Kpi({ icon, label, value, format, tone, note }) {
  const shown = useCountUp(value);
  return (
    <div className={`kpi${tone ? ` kpi-${tone}` : ''}`}>
      <span className="kpi-icon"><Icon name={icon} size="20" /></span>
      <div>
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{format ? format(shown) : Math.round(shown)}</div>
        {note && <div className="kpi-note">{note}</div>}
      </div>
    </div>
  );
}

function OrderCard({ order, onAdvance }) {
  const age = minutesAgo(order.created_at);
  const action = ACTIONS[order.status];
  const pickup = order.fulfilment === 'pickup';
  const label = action && (order.status === 'ready' && pickup ? action.pickupLabel : action.label);
  const items = (order.order_items || []).map((it) => `${it.quantity || it.qty || 1} ${it.dish_name || it.name}`).join(', ');
  const late = ['received', 'confirmed'].includes(order.status) && age >= 10;

  return (
    <article className={`tcard${late ? ' is-late' : ''}`}>
      <header>
        <strong>{order.order_code}</strong>
        <span className={`tcard-age${late ? ' warn' : ''}`}>{age < 1 ? 'just now' : `${age} min`}</span>
      </header>
      <div className="tcard-who">{order.customer_name}</div>
      <p className="tcard-items">{items}</p>
      <footer>
        <span className="tcard-tag">{pickup ? 'Pickup' : 'Delivery'}</span>
        <span className="tcard-total">{formatMoney(order.total)}</span>
      </footer>
      {action && (
        <button type="button" className="tcard-go" onClick={() => onAdvance(order)} disabled={saving}>
          {label}
        </button>
      )}
    </article>
  );
}

export default function Today() {
  const [orders, setOrders] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setLoadError(false);
    try {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const [rows, menu] = await Promise.all([fetchOrders({ dateFrom: start.toISOString() }), fetchDishes()]);
      setOrders(rows.filter((o) => isTodayAccra(o.created_at)));
      setDishes(menu);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Refresh when the layout hears about a new order, and every half minute.
  useEffect(() => {
    const refresh = () => load(true);
    window.addEventListener('pistachio:new-order', refresh);
    const timer = setInterval(refresh, 30000);
    return () => { window.removeEventListener('pistachio:new-order', refresh); clearInterval(timer); };
  }, [load]);

  const stats = useMemo(() => {
    const live = orders.filter((o) => o.status !== 'cancelled');
    const paid = live.filter((o) => o.payment_status === 'paid');
    const revenue = paid.reduce((s, o) => s + Number(o.total || 0), 0);
    const waiting = live.filter((o) => ['received', 'confirmed'].includes(o.status));
    const attention = waiting.filter((o) => minutesAgo(o.created_at) >= 10).length;

    const hours = Array.from({ length: 16 }, (_, i) => ({ hour: i + 8, count: 0 }));
    live.forEach((o) => {
      const h = Number(new Date(o.created_at).toLocaleString('en-GB', { timeZone: 'Africa/Accra', hour: '2-digit', hour12: false }));
      const slot = hours.find((x) => x.hour === h);
      if (slot) slot.count += 1;
    });

    const byDish = {};
    live.forEach((o) => (o.order_items || []).forEach((it) => {
      const name = it.dish_name || it.name;
      byDish[name] = (byDish[name] || 0) + Number(it.quantity || it.qty || 1);
    }));
    const top = Object.entries(byDish).sort((a, b) => b[1] - a[1]).slice(0, 5);

    return { count: live.length, revenue, aov: paid.length ? revenue / paid.length : 0, attention, hours, top };
  }, [orders]);

  const advance = async (order) => {
    const action = ACTIONS[order.status];
    if (!action || saving) return;
    const next = order.status === 'ready' && order.fulfilment === 'pickup' ? action.pickupTo : action.to;
    const before = orders;
    setOrders((rows) => rows.map((o) => (o.id === order.id ? { ...o, status: next } : o)));
    setSaving(true);
    try {
      await updateOrderStatus(order.id, next, `Moved to ${STATUS_LABELS[next]}`);
      showToast(`${order.order_code} is now ${STATUS_LABELS[next].toLowerCase()}`);
    } catch (err) {
      setOrders(before);
      showToast(err?.message || 'Could not update that order.', 'error');
    } finally { setSaving(false); }
  };

  const toggleDish = async (dish) => {
    if (saving) return;
    const next = !dish.is_available;
    setDishes((rows) => rows.map((d) => (d.id === dish.id ? { ...d, is_available: next } : d)));
    setSaving(true);
    try {
      await setDishAvailable(dish.id, next);
      showToast(next ? `${dish.name} is back on the menu` : `${dish.name} is sold out`);
    } catch {
      setDishes((rows) => rows.map((d) => (d.id === dish.id ? { ...d, is_available: !next } : d)));
      showToast('Could not change that dish.', 'error');
    } finally { setSaving(false); }
  };

  const header = (
    <div className="page-header">
      <div>
        <h1>{greeting()}</h1>
        <p className="page-sub">{new Date().toLocaleDateString('en-GB', { timeZone: 'Africa/Accra', weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </div>
      <div className="page-header-actions"><Link to="/admin/orders" className="btn btn-primary">All orders</Link></div>
    </div>
  );

  if (loading) return <div className="page page-shell">{header}<AdminSkeletonText width="30%" /><AdminSkeletonCards count={4} /><AdminSkeletonCards count={4} /></div>;
  if (loadError) return <div className="page page-shell">{header}<AdminErrorState message={'Could not load today\u2019s dashboard.'} onRetry={load} /></div>;

  const peak = Math.max(1, ...stats.hours.map((h) => h.count));
  const topMax = Math.max(1, ...stats.top.map(([, n]) => n));
  const quickDishes = dishes.filter((d) => !d.is_hidden).slice(0, 8);

  return (
    <div className="page page-shell today">
      {header}

      <section className="kpi-grid" aria-label="Today at a glance">
        <Kpi icon="report" label="Sales today" value={stats.revenue} format={(v) => formatMoney(v)} />
        <Kpi icon="orders" label="Orders today" value={stats.count} tone="ochre" />
        <Kpi icon="star" label="Average order" value={stats.aov} format={(v) => formatMoney(v)} />
        <Kpi icon="clock" label="Waiting too long" value={stats.attention} tone={stats.attention ? 'red' : undefined} note={stats.attention ? 'Over 10 minutes' : 'All caught up'} />
      </section>

      <section className="board" aria-label="Live orders">
        {COLUMNS.map((col) => {
          const rows = orders.filter((o) => col.statuses.includes(o.status));
          return (
            <div className={`board-col board-${col.key}`} key={col.key}>
              <div className="board-head">
                <div><h2>{col.title}</h2><span>{col.hint}</span></div>
                <b>{rows.length}</b>
              </div>
              <div className="board-list">
                {rows.length === 0 && <div className="empty-warm" style={{ margin: 0, padding: 20, border: 0, background: 'none' }}>
                  <div className="empty-icon" style={{ width: 40, height: 40, fontSize: 24 }}><Icon name="orders" size="20" /></div>
                    <h3 style={{ fontSize: '0.9rem', marginBottom: 6 }}>Nothing here</h3>
                  <p style={{ fontSize: '0.8rem', margin: 0, color: 'var(--color-text-muted)' }}>{col.hint}</p>
                </div>}
                {rows.map((o) => <OrderCard key={o.id} order={o} onAdvance={advance} />)}
              </div>
            </div>
          );
        })}
      </section>

      <div className="today-grid">
        <section className="panel" aria-label="Orders per hour">
          <h2>Orders by hour</h2>
          <div className="bars" role="img" aria-label="Bar chart of orders per hour">
            {stats.hours.map((h) => (
              <div key={h.hour} className="bar" title={`${h.count} orders`}>
                <i style={{ height: `${(h.count / peak) * 100}%` }} className={h.count ? 'on' : ''} />
                <span>{h.hour % 2 === 0 ? (h.hour > 12 ? h.hour - 12 : h.hour) : ''}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel" aria-label="Best sellers today">
          <h2>Best sellers</h2>
          {stats.top.length === 0 ? <div className="empty-warm" style={{ margin: 0, padding: 20, border: 0, background: 'none' }}>
            <div className="empty-icon" style={{ width: 40, height: 40, fontSize: 24 }}>&#10022;</div>
            <h3 style={{ fontSize: '0.9rem', marginBottom: 6 }}>No sales yet today</h3>
            <p className="cell-muted" style={{ fontSize: '0.8rem' }}>As orders come in, your best sellers will rank here.</p>
          </div> : (
            <ul className="rank">
              {stats.top.map(([name, n]) => (
                <li key={name}>
                  <span>{name}</span>
                  <div><i style={{ width: `${(n / topMax) * 100}%` }} /></div>
                  <b>{n}</b>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-label="Sold out switches">
          <h2>Sold out in one tap</h2>
          <ul className="switches">
            {quickDishes.map((d) => (
              <li key={d.id}>
                <span className={d.is_available ? '' : 'off'}>{d.name}</span>
                <button type="button" role="switch" aria-checked={d.is_available} aria-label={`${d.name} available`} className={`sw${d.is_available ? ' on' : ''}`} onClick={() => toggleDish(d)} disabled={saving} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
