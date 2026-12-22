import { BarChart3, ChefHat, ClipboardList, LayoutDashboard, LogOut, Menu, PlusCircle, Store, UtensilsCrossed } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  getDashboardSummary,
  getKitchens,
  getMe,
  getMenuItems,
  getOrders,
  getStoredToken,
  logout,
  setStoredToken,
  setUnauthorizedHandler,
} from './api/client';
import { DashboardView } from './components/DashboardView';
import { KitchenDisplayView } from './components/KitchenDisplayView';
import { KitchenManagementView } from './components/KitchenManagementView';
import { LoginView } from './components/LoginView';
import { MenuManagementView } from './components/MenuManagementView';
import { OrderEntryView } from './components/OrderEntryView';
import { OrderListView } from './components/OrderListView';
import { SalesReportView } from './components/SalesReportView';
import { ThemeToggle, type ThemeMode } from './components/ThemeToggle';
import type { DashboardSummary, Kitchen, MenuItem, Order, User } from './types';

type ActiveTab = 'dashboard' | 'new-order' | 'orders' | 'reports' | 'menu' | 'kitchens';

function getInitialTheme(): ThemeMode {
  const saved = localStorage.getItem('spicebox_theme');
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(Boolean(getStoredToken()));
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isKitchenRoute, setIsKitchenRoute] = useState<boolean>(
    () => window.location.pathname === '/kitchen-display'
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [kitchens, setKitchens] = useState<Kitchen[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const [kitchenFilter, setKitchenFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('spicebox_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setStoredToken(null);
      setUser(null);
      setSessionNotice('Your session has expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }

    getMe()
      .then((res) => setUser(res.user))
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const data = await getDashboardSummary();
      setSummary(data);
      setGlobalError(null);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Unable to refresh dashboard summary.');
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const data = await getOrders({
        kitchen_id: kitchenFilter || undefined,
        status: statusFilter || undefined,
        search: searchFilter || undefined,
      });
      setOrders(data);
      setGlobalError(null);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoadingOrders(false);
    }
  }, [kitchenFilter, statusFilter, searchFilter]);

  const navigateToKitchenDisplay = useCallback(() => {
    if (window.location.pathname !== '/kitchen-display') {
      window.history.pushState({}, '', '/kitchen-display');
    }
    setIsKitchenRoute(true);
    setSidebarOpen(false);
  }, []);

  const navigateToAdmin = useCallback((tab?: ActiveTab) => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setIsKitchenRoute(false);
    if (tab) setActiveTab(tab);
    setSidebarOpen(false);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setIsKitchenRoute(window.location.pathname === '/kitchen-display');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!user) return;
    getKitchens().then(setKitchens).catch(() => {});
    if (user.role === 'admin') {
      getMenuItems().then(setMenuItems).catch(() => {});
      loadSummary();
    } else if (user.role === 'kitchen_staff') {
      navigateToKitchenDisplay();
    }
  }, [user, loadSummary, navigateToKitchenDisplay]);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    loadOrders();
  }, [user, loadOrders]);

  // 2-second polling for admin dashboard & order list so KDS updates appear within 3 seconds
  useEffect(() => {
    if (!user || user.role !== 'admin' || isKitchenRoute) return;
    const intervalId = window.setInterval(() => {
      loadSummary();
      loadOrders();
    }, 2000);
    return () => window.clearInterval(intervalId);
  }, [user, isKitchenRoute, loadSummary, loadOrders]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Clear local session even if token already expired
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  };

  if (authChecking) {
    return (
      <div className="login-page">
        <div style={{ fontSize: 15, color: 'var(--text-secondary)' }}>Loading SpiceBox OMS...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        theme={theme}
        sessionNotice={sessionNotice}
        onToggleTheme={toggleTheme}
        onLoginSuccess={(loggedInUser) => {
          setSessionNotice(null);
          setGlobalError(null);
          setUser(loggedInUser);
        }}
      />
    );
  }

  if (user.role === 'kitchen_staff' || isKitchenRoute) {
    return (
      <KitchenDisplayView
        user={user}
        kitchens={kitchens}
        theme={theme}
        onToggleTheme={toggleTheme}
        onBackToAdmin={user.role === 'admin' ? () => navigateToAdmin('dashboard') : undefined}
        onLogout={handleLogout}
      />
    );
  }

  const pageTitle =
    activeTab === 'dashboard'
      ? 'Dashboard'
      : activeTab === 'new-order'
        ? 'Order Entry'
        : activeTab === 'reports'
          ? 'Sales Reports'
          : activeTab === 'menu'
            ? 'Menu Management'
            : activeTab === 'kitchens'
              ? 'Kitchen Locations'
              : 'Orders';

  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">SB</div>
          <div>
            <div className="brand-title">SpiceBox</div>
            <div className="brand-subtitle">Cloud Kitchen OMS</div>
          </div>
        </div>

        <div className="nav-section-label">Operations</div>
        <nav className="nav-list">
          <button
            type="button"
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('dashboard');
              setSidebarOpen(false);
            }}
          >
            <span className="nav-item-left">
              <LayoutDashboard size={17} />
              <span>Dashboard</span>
            </span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'new-order' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('new-order');
              setSidebarOpen(false);
            }}
          >
            <span className="nav-item-left">
              <PlusCircle size={17} />
              <span>New Order</span>
            </span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('orders');
              setSidebarOpen(false);
            }}
          >
            <span className="nav-item-left">
              <ClipboardList size={17} />
              <span>Orders</span>
            </span>
            {summary && <span className="nav-count mono">{summary.total_orders_today}</span>}
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('reports');
              setSidebarOpen(false);
            }}
          >
            <span className="nav-item-left">
              <BarChart3 size={17} />
              <span>Sales Reports</span>
            </span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'menu' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('menu');
              setSidebarOpen(false);
            }}
          >
            <span className="nav-item-left">
              <UtensilsCrossed size={17} />
              <span>Menu Items</span>
            </span>
          </button>

          <button
            type="button"
            className={`nav-item ${activeTab === 'kitchens' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('kitchens');
              setSidebarOpen(false);
            }}
          >
            <span className="nav-item-left">
              <Store size={17} />
              <span>Kitchens</span>
            </span>
          </button>

          <button
            type="button"
            className="nav-item"
            onClick={navigateToKitchenDisplay}
          >
            <span className="nav-item-left">
              <ChefHat size={17} />
              <span>Kitchen Display</span>
            </span>
          </button>
        </nav>

        <div className="sidebar-status-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
            <span className="status-dot" />
            <span>{kitchens.length || 3} Kitchens Online</span>
          </div>
          <div style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
            Week 5 • Full-Stack Integration
          </div>
        </div>
      </aside>

      <div className="main-area" onClick={() => sidebarOpen && setSidebarOpen(false)}>
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Toggle navigation"
              onClick={(e) => {
                e.stopPropagation();
                setSidebarOpen((prev) => !prev);
              }}
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 className="page-title">{pageTitle}</h1>
              <div className="page-breadcrumb">SpiceBox Cloud Kitchen</div>
            </div>
          </div>

          <div className="topbar-right">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <div className="user-pill">
              <span className="user-avatar">{initials || 'AD'}</span>
              <span>{user.name}</span>
            </div>
            <button type="button" className="btn-ghost" onClick={handleLogout} title="Sign Out">
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="content">
          {globalError && (
            <div className="alert alert-error" role="alert">
              <strong>Sync Warning:</strong> {globalError}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              summary={summary}
              loading={loadingSummary}
              onRefresh={loadSummary}
              onCreateOrder={() => setActiveTab('new-order')}
              onViewOrdersByKitchen={(id) => {
                setKitchenFilter(String(id));
                setActiveTab('orders');
              }}
            />
          )}

          {activeTab === 'new-order' && (
            <OrderEntryView
              kitchens={kitchens}
              menuItems={menuItems}
              onOrderCreated={() => {
                loadSummary();
                loadOrders();
              }}
              onGoToOrders={() => setActiveTab('orders')}
            />
          )}

          {activeTab === 'orders' && (
            <OrderListView
              orders={orders}
              kitchens={kitchens}
              loading={loadingOrders}
              kitchenFilter={kitchenFilter}
              statusFilter={statusFilter}
              searchFilter={searchFilter}
              onKitchenFilterChange={setKitchenFilter}
              onStatusFilterChange={setStatusFilter}
              onSearchFilterChange={setSearchFilter}
              onRefresh={loadOrders}
              onCreateOrder={() => setActiveTab('new-order')}
            />
          )}

          {activeTab === 'reports' && <SalesReportView kitchens={kitchens} />}

          {activeTab === 'menu' && (
            <MenuManagementView
              onMenuItemsUpdated={() => {
                getMenuItems().then(setMenuItems).catch(() => {});
              }}
            />
          )}

          {activeTab === 'kitchens' && (
            <KitchenManagementView
              onKitchensUpdated={() => {
                getKitchens().then(setKitchens).catch(() => {});
                loadSummary();
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
