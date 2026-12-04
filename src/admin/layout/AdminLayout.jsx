/* global CustomEvent */
import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../lib/context/AuthContext';
import { signOut } from '../../lib/services/auth';
import { supabase } from '../../lib/supabase';
import { fetchSettings, updateSettings } from '../services/admin';
import Icon from '../components/Icon';
import MobileTabBar from './MobileTabBar';
import CommandPalette from '../components/CommandPalette';
import { playChime, isMuted, setMuted } from '../lib/alerts';
import { useToast } from '../../lib/context/ToastContext';

const GROUPS = [
  {
    label: 'Overview',
    icon: 'dashboard',
    items: [
      { to: '/admin/today', label: 'Today', icon: 'dashboard' },
      { to: '/admin/orders', label: 'Orders', icon: 'orders' },
      { to: '/admin/report', label: 'Reports', icon: 'report' },
    ],
  },
  {
    label: 'Menu',
    icon: 'menu',
    items: [
      { to: '/admin/menu', label: 'Menus', icon: 'menu' },
      { to: '/admin/dishes', label: 'Dishes', icon: 'dishes' },
      { to: '/admin/addons', label: 'Add-ons', icon: 'addon' },
      { to: '/admin/86', label: '86 board', icon: 'tag' },
    ],
  },
  {
    label: 'Delivery',
    icon: 'riders',
    items: [
      { to: '/admin/riders', label: 'Riders', icon: 'riders' },
      { to: '/admin/zones', label: 'Delivery zones', icon: 'zones' },
    ],
  },
  {
    label: 'Website',
    icon: 'star',
    items: [
      { to: '/admin/events', label: 'Events', icon: 'star' },
    ],
  },
  {
    label: 'Guests & team',
    icon: 'customers',
    items: [
      { to: '/admin/customers', label: 'Customers', icon: 'customers' },
      { to: '/admin/reviews', label: 'Reviews', icon: 'reviews' },
      { to: '/admin/subscribers', label: 'Subscribers', icon: 'subscribers' },
      { to: '/admin/staff', label: 'Staff', icon: 'staff' },
    ],
  },
  {
    label: 'Cafe operations',
    icon: 'settings',
    items: [
      { to: '/admin/hours', label: 'Opening hours', icon: 'hours' },
      { to: '/admin/settings', label: 'Settings', icon: 'settings' },
    ],
  },
];

const ALL_LINKS = GROUPS.flatMap((g) => g.items);

const PAGE_TITLES = {
  '/admin/today': 'Today',
  '/admin/orders': 'Orders',
  '/admin/menu': 'Menus',
  '/admin/dishes': 'Dishes',
  '/admin/addons': 'Add-ons',
  '/admin/86': '86 board',
  '/admin/riders': 'Riders',
  '/admin/zones': 'Delivery zones',
  '/admin/events': 'Events',
  '/admin/customers': 'Customers',
  '/admin/reviews': 'Reviews',
  '/admin/subscribers': 'Subscribers',
  '/admin/staff': 'Staff',
  '/admin/hours': 'Opening hours',
  '/admin/report': 'Reports',
  '/admin/settings': 'Settings',
};

function pageTitleFor(pathname) {
  const exact = PAGE_TITLES[pathname];
  if (exact) return exact;
  if (pathname === '/admin' || pathname === '/admin/') return 'Today';
  const seg = pathname.split('/').filter(Boolean).pop();
  return seg ? seg.charAt(0).toUpperCase() + seg.slice(1) : 'Admin';
}

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading, isAdmin } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [settings, setSettings] = useState({});
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [acceptingOrders, setAcceptingOrders] = useState(true);
  const [newOrderCount, setNewOrderCount] = useState(0);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const { showToast } = useToast();

  const page = pageTitleFor(location.pathname);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const s = await fetchSettings();
        setSettings(s);
        setAcceptingOrders(s.accepting_orders !== false);
      } catch (e) {
        if (import.meta.env.DEV) console.warn('settings load failed', e);
      } finally {
        if (active) setSettingsLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) return;
    const channel = supabase.channel('admin-topbar');
    const handleInsert = (payload) => {
      const order = payload.new;
      if (order.payment_status !== 'paid') return;
      setNewOrderCount((c) => c + 1);
      showToast(`New order ${order.order_code || ''} from ${order.customer_name || 'a guest'}`.replace('  ', ' '));
      // The Orders page rings its own chime, so only ring here on other pages.
      if (!window.location.pathname.startsWith('/admin/orders')) playChime();
      window.dispatchEvent(new CustomEvent('pistachio:new-order', { detail: order }));
    };
    channel
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, handleInsert)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, showToast]);

  useEffect(() => {
    document.title = `${newOrderCount ? `(${newOrderCount}) ` : ''}${page} \u2014 Pistachio Admin`;
    return () => { document.title = 'Pistachio Caf\u00e9 \u2014 Admin'; };
  }, [location.pathname, page, newOrderCount]);

  useEffect(() => {
    const onKey = (event) => {
      const typing = /input|textarea|select/i.test(event.target?.tagName || '') || event.target?.isContentEditable;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((o) => !o);
      } else if (event.key === '/' && !typing) {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    const closeMenus = () => setUserMenuOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('click', closeMenus);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('click', closeMenus); };
  }, []);

  // Visiting the orders page clears the unseen-orders badge.
  useEffect(() => {
    if (location.pathname.startsWith('/admin/orders')) setNewOrderCount(0);
  }, [location.pathname]);

  async function saveSetting(key, value) {
    try {
      await updateSettings({ [key]: value });
      setSettings((s) => ({ ...s, [key]: value }));
    } catch (e) {
      // swallowed; setting still toggled optimistically above
    }
  }

  async function handleLogout() {
    await signOut();
    navigate('/admin/login', { replace: true });
  }

  const exact = ALL_LINKS.find((l) => location.pathname === l.to);
  const activeTo = exact ? exact.to : null;

  const visibleGroups = isAdmin ? GROUPS : GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => i.to === '/admin/today' || i.to === '/admin/orders'),
  })).filter((g) => g.items.length > 0);


  const paletteItems = [
    ...visibleGroups.flatMap((g) => g.items.map((i) => ({ label: i.label, hint: g.label, icon: i.icon, run: () => navigate(i.to) }))),
    ...(isAdmin ? [{ label: acceptingOrders ? 'Pause online orders' : 'Resume online orders', hint: 'Action', icon: 'pause', run: () => { setAcceptingOrders(!acceptingOrders); saveSetting('accepting_orders', !acceptingOrders); } }] : []),
    { label: 'View the website', hint: 'Action', icon: 'eye', run: () => window.open('/', '_blank') },
    { label: 'Sign out', hint: 'Action', icon: 'logout', run: handleLogout },
  ];

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <button className="sidebar-toggle" aria-label="Toggle navigation" onClick={() => setSidebarCollapsed((c) => !c)}>
          <Icon name={sidebarCollapsed ? 'chevronRight' : 'menu'} size="22" />
        </button>
        <h1 className="admin-title">{page}</h1>
        <button type="button" className="cmdk-trigger" onClick={() => setPaletteOpen(true)} aria-label="Search or jump to a page">
          <Icon name="search" size="16" />
          <span>Search or jump to</span>
          <kbd>Ctrl K</kbd>
        </button>
        <div className="admin-topbar-controls">
          {isAdmin && (
            <label className={`accepting-pill${acceptingOrders ? ' on' : ''}`} htmlFor="accepting-orders" title="Turn online ordering on or off">
              <input
                id="accepting-orders"
                type="checkbox"
                checked={acceptingOrders}
                onChange={(e) => {
                  setAcceptingOrders(e.target.checked);
                  saveSetting('accepting_orders', e.target.checked);
                  showToast(e.target.checked ? 'Online ordering is on' : 'Online ordering is paused');
                }}
              />
              <i aria-hidden="true" />
              <span>{acceptingOrders ? 'Taking orders' : 'Orders paused'}</span>
            </label>
          )}
          <button
            type="button"
            className="icon-pill"
            aria-pressed={!muted}
            aria-label={muted ? 'Turn order sound on' : 'Turn order sound off'}
            title={muted ? 'Order sound is off' : 'Order sound is on'}
            onClick={() => { const next = !muted; setMuted(next); setMutedState(next); if (!next) playChime(); }}
          >
            <Icon name={muted ? 'pause' : 'play'} size="16" />
          </button>
          <Link to="/admin/orders" className="icon-pill" aria-label={`New paid orders: ${newOrderCount}`} title={`New paid orders: ${newOrderCount}`}>
            <Icon name="orders" size="16" />
            {newOrderCount > 0 && <span className="badge-count">{newOrderCount}</span>}
          </Link>
          <div className="control-group user-menu" onClick={(e) => { e.stopPropagation(); setUserMenuOpen((o) => !o); }}>
            <span className="avatar" aria-hidden="true">{(user?.email || 'P').charAt(0).toUpperCase()}</span>
            <div className="user-email" title={user?.email || ''}>{user?.email || 'Signed in'}</div>
            {userMenuOpen && (
              <div className="user-menu-popup">
                <div className="user-menu-item">{user?.email}</div>
                <a className="user-menu-item" href="/" target="_blank" rel="noreferrer">View the website</a>
                <button className="user-menu-item admin-logout" onClick={handleLogout}>Sign out</button>
              </div>
            )}
          </div>
        </div>
      </header>
      <aside className={`admin-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`} aria-label="Admin navigation">
        <div className="admin-brand" onClick={() => setSidebarCollapsed((c) => !c)}>
          <img className="admin-brand-logo" src="/images/brand/logo.svg" alt="Pistachio" />
          <span className="admin-brand-tag">Admin</span>
        </div>
        <nav>
          {visibleGroups.map((group) => (
            <div key={group.label} className="nav-group">
              <h3 className="nav-group-label">{group.label}</h3>
              {group.items.map((item) => {
                const isActive = location.pathname === item.to || (item.to !== '/admin/today' && location.pathname.startsWith(`${item.to}/`));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => setDrawerOpen(false)}
                  >
                    <span className="nav-icon"><Icon name={item.icon} size="18" /></span>
                    <span className="nav-label">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span className="user-email" title={user?.email || ''}>{user?.email || 'Signed in'}</span>
          </div>
          <button className="admin-logout" onClick={handleLogout}><Icon name="logout" size="16" style={{ marginRight: 6 }} /> Sign out</button>
        </div>
      </aside>
      <main className="admin-main"><Outlet /></main>

      <div className={`drawer-overlay ${drawerOpen ? 'open' : ''}`} onClick={() => setDrawerOpen(false)}></div>
      <div className={`mobile-drawer ${drawerOpen ? 'open' : ''}`} onClick={(e) => e.stopPropagation()}>
        <button className="drawer-close" onClick={() => setDrawerOpen(false)} aria-label="Close menu"><Icon name="close" size="20" /></button>
        <nav>
          {visibleGroups.map((group) => (
            <div key={group.label} className="nav-group">
              <h3 className="nav-group-label">{group.label}</h3>
              {group.items.map((item) => {
                const isActive = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => setDrawerOpen(false)}
                  >
                    <span className="nav-icon"><Icon name={item.icon} size="18" /></span>
                    <span className="nav-label">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="admin-sidebar-footer" style={{ marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span className="user-email" title={user?.email || ''}>{user?.email || 'Signed in'}</span>
          </div>
          <button className="admin-logout" onClick={handleLogout}><Icon name="logout" size="16" style={{ marginRight: 6 }} /> Sign out</button>
        </div>
      </div>

      <MobileTabBar onMore={() => setDrawerOpen(true)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} items={paletteItems} />

      {loading ? <div className="admin-shell-loading" /> : null}
    </div>
  );
}
