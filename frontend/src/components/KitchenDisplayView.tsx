import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  LogOut,
  RefreshCw,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getKitchenOrders, updateOrderStatus } from '../api/client';
import type { Kitchen, Order, OrderStatus, User } from '../types';
import { ThemeToggle, type ThemeMode } from './ThemeToggle';

interface KitchenDisplayViewProps {
  user: User;
  kitchens: Kitchen[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToAdmin?: () => void;
  onLogout: () => void;
}

type KdsStatusFilter = 'active' | 'New' | 'Preparing' | 'Ready' | 'all';

function getStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'New':
      return 'badge badge-new';
    case 'Preparing':
      return 'badge badge-preparing';
    case 'Ready':
      return 'badge badge-ready';
    case 'Completed':
      return 'badge badge-completed';
    case 'Cancelled':
      return 'badge badge-cancelled';
  }
}

function formatElapsed(isoDate: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(isoDate).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  return `${hrs}h ${diffMin % 60}m ago`;
}

export function KitchenDisplayView({
  user,
  kitchens,
  theme,
  onToggleTheme,
  onBackToAdmin,
  onLogout,
}: KitchenDisplayViewProps) {
  const isStaffLocked = user.role === 'kitchen_staff' && user.kitchen_id !== null;

  const [selectedKitchenId, setSelectedKitchenId] = useState<number | null>(() => {
    if (isStaffLocked && user.kitchen_id) return user.kitchen_id;
    return kitchens[0]?.id ?? null;
  });

  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<KdsStatusFilter>('active');
  const [loading, setLoading] = useState<boolean>(true);
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  const successTimerRef = useRef<number | null>(null);
  const inFlightPollRef = useRef<boolean>(false);

  const effectiveKitchenId = useMemo(() => {
    if (isStaffLocked && user.kitchen_id) return user.kitchen_id;
    if (selectedKitchenId && kitchens.some((k) => k.id === selectedKitchenId)) {
      return selectedKitchenId;
    }
    return kitchens[0]?.id ?? null;
  }, [isStaffLocked, user.kitchen_id, selectedKitchenId, kitchens]);

  const selectedKitchen = useMemo(
    () => kitchens.find((k) => k.id === effectiveKitchenId) ?? null,
    [kitchens, effectiveKitchenId]
  );

  // Live header clock (ticks every second)
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (successTimerRef.current !== null) {
        window.clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  const fetchOrders = useCallback(
    async (showSpinner = false) => {
      if (!effectiveKitchenId) {
        setLoading(false);
        return;
      }
      if (inFlightPollRef.current && !showSpinner) return;

      inFlightPollRef.current = true;
      if (showSpinner) setLoading(true);

      try {
        const res = await getKitchenOrders(effectiveKitchenId);
        // Deduplicate by order.id just in case, preserving backend FIFO order
        const seen = new Set<number>();
        const uniqueOrders: Order[] = [];
        for (const order of res.data) {
          if (!seen.has(order.id)) {
            seen.add(order.id);
            uniqueOrders.push(order);
          }
        }
        setOrders(uniqueOrders);
        setIsConnected(true);
        setConnectionError(null);
      } catch (err) {
        setIsConnected(false);
        setConnectionError(
          err instanceof Error
            ? err.message
            : 'Unable to reach server. Display may not be current.'
        );
      } finally {
        inFlightPollRef.current = false;
        if (showSpinner) setLoading(false);
      }
    },
    [effectiveKitchenId]
  );

  // Initial load + 2-second polling for real-time updates (< 3s requirement)
  useEffect(() => {
    fetchOrders(true);
    const intervalId = window.setInterval(() => {
      fetchOrders(false);
    }, 2000);

    return () => window.clearInterval(intervalId);
  }, [fetchOrders]);

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    if (updatingOrderId !== null) return;

    setActionError(null);
    setSuccessMessage(null);
    setUpdatingOrderId(order.id);

    try {
      const res = await updateOrderStatus(order.id, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? res.data : o)));
      setIsConnected(true);
      setConnectionError(null);
      setSuccessMessage(res.message);

      if (successTimerRef.current !== null) {
        window.clearTimeout(successTimerRef.current);
      }
      successTimerRef.current = window.setTimeout(() => {
        setSuccessMessage(null);
      }, 4000);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update order status. Please try again.'
      );
      // Re-sync with backend in case status was changed elsewhere
      fetchOrders(false);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const counts = useMemo(() => {
    let newCount = 0;
    let preparingCount = 0;
    let readyCount = 0;
    for (const o of orders) {
      if (o.status === 'New') newCount++;
      else if (o.status === 'Preparing') preparingCount++;
      else if (o.status === 'Ready') readyCount++;
    }
    return {
      newCount,
      preparingCount,
      readyCount,
      activeCount: newCount + preparingCount,
    };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (statusFilter === 'active') {
      return orders.filter((o) => o.status === 'New' || o.status === 'Preparing' || o.status === 'Ready');
    }
    if (statusFilter === 'all') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const nowMs = now.getTime();

  return (
    <div className="kds-page">
      <header className="kds-header">
        <div className="kds-header-left">
          <div className="brand" style={{ padding: 0 }}>
            <div className="brand-mark">SB</div>
            <div>
              <div className="brand-title">SpiceBox Cloud Kitchen</div>
              <div className="brand-subtitle">Kitchen Display System</div>
            </div>
          </div>

          {isStaffLocked ? (
            <div className="kitchen-badge" style={{ fontSize: 13, padding: '7px 12px' }}>
              <ChefHat size={15} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />
              {selectedKitchen ? `${selectedKitchen.name} (${selectedKitchen.location})` : `Kitchen #${effectiveKitchenId}`}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label htmlFor="kds-kitchen-select" style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                Kitchen:
              </label>
              <select
                id="kds-kitchen-select"
                className="select"
                style={{ width: 'auto', minWidth: 210, padding: '7px 12px' }}
                value={effectiveKitchenId ?? ''}
                onChange={(e) => {
                  setActionError(null);
                  setSuccessMessage(null);
                  setSelectedKitchenId(Number(e.target.value));
                }}
              >
                {kitchens.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.name} — {k.location}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="kds-header-meta">
          <div className="kds-clock-pill mono" title="Current date and time">
            <Clock size={14} />
            <span>{now.toLocaleDateString()}</span>
            <span>{now.toLocaleTimeString()}</span>
          </div>

          <div className="kds-clock-pill mono">
            <span>Active: {counts.activeCount}</span>
            <span style={{ color: 'var(--text-secondary)' }}>|</span>
            <span>Ready: {counts.readyCount}</span>
          </div>

          <div
            className={`kds-conn-pill ${isConnected ? 'connected' : 'disconnected'}`}
            role="status"
            aria-live="polite"
          >
            <span className="kds-conn-dot" />
            {isConnected ? (
              <>
                <Wifi size={14} />
                <span>Live • 2s</span>
              </>
            ) : (
              <>
                <WifiOff size={14} />
                <span>Disconnected</span>
              </>
            )}
          </div>

          <button
            type="button"
            className="btn-ghost"
            onClick={() => fetchOrders(true)}
            disabled={loading}
            title="Refresh / Reconnect"
          >
            <RefreshCw size={15} />
            <span>{isConnected ? 'Refresh' : 'Reconnect'}</span>
          </button>

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />

          {onBackToAdmin && user.role === 'admin' && (
            <button type="button" className="btn-ghost" onClick={onBackToAdmin}>
              <ArrowLeft size={15} />
              <span>Admin</span>
            </button>
          )}

          <button type="button" className="btn-ghost" onClick={onLogout} title="Sign Out">
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <div className="kds-toolbar">
        <div className="filter-pills" style={{ marginBottom: 0 }} role="group" aria-label="Filter KDS orders by status">
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'active' ? 'active' : ''}`}
            onClick={() => setStatusFilter('active')}
          >
            Live Queue ({counts.newCount + counts.preparingCount + counts.readyCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'New' ? 'active' : ''}`}
            onClick={() => setStatusFilter('New')}
          >
            New ({counts.newCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'Preparing' ? 'active' : ''}`}
            onClick={() => setStatusFilter('Preparing')}
          >
            Preparing ({counts.preparingCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'Ready' ? 'active' : ''}`}
            onClick={() => setStatusFilter('Ready')}
          >
            Ready ({counts.readyCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            All ({orders.length})
          </button>
        </div>

        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Showing orders for <strong>{selectedKitchen?.name ?? 'Selected Kitchen'}</strong>
        </div>
      </div>

      <main className="kds-content">
        {!isConnected && (
          <div className="alert alert-error" role="alert" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={18} />
              <span>
                <strong>Connection Lost:</strong> {connectionError || 'Unable to reach server. Display may not be current.'}
              </span>
            </div>
            <button type="button" className="btn-ghost" onClick={() => fetchOrders(true)}>
              <RefreshCw size={14} />
              <span>Reconnect Now</span>
            </button>
          </div>
        )}

        {actionError && (
          <div className="alert alert-error" role="alert">
            <strong>Update Failed:</strong> {actionError}
          </div>
        )}

        {successMessage && (
          <div className="alert alert-success" role="status" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={18} />
            <span>{successMessage}</span>
          </div>
        )}

        {loading && orders.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--text-secondary)' }}>
            Loading kitchen orders...
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
            No orders in this view for {selectedKitchen?.name ?? 'this kitchen'}.
          </div>
        ) : (
          <div className="kds-grid">
            {visibleOrders.map((order) => {
              const isUpdating = updatingOrderId === order.id;
              const statusClass =
                order.status === 'Preparing'
                  ? 'status-preparing'
                  : order.status === 'Ready'
                    ? 'status-ready'
                    : '';

              return (
                <article key={order.id} className={`kds-card ${statusClass}`}>
                  <div className="kds-card-head">
                    <div>
                      <div className="kds-order-number mono">{order.order_number}</div>
                      <div className="kds-meta-row" style={{ marginTop: 4 }}>
                        <span className="mono">{new Date(order.created_at).toLocaleTimeString()}</span>
                        <span>•</span>
                        <span className="mono">{formatElapsed(order.created_at, nowMs)}</span>
                      </div>
                    </div>
                    <span className={getStatusBadgeClass(order.status)} style={{ fontSize: 13, padding: '6px 12px' }}>
                      {order.status}
                    </span>
                  </div>

                  <div className="kds-meta-row">
                    <span className="kitchen-badge">{order.order_source}</span>
                    {order.table_number && (
                      <span className="kitchen-badge mono">Table: {order.table_number}</span>
                    )}
                    {order.delivery_details && (
                      <span className="kitchen-badge">{order.delivery_details}</span>
                    )}
                    {order.customer_name && (
                      <span className="kitchen-badge">Customer: {order.customer_name}</span>
                    )}
                  </div>

                  <div className="kds-items-list">
                    {order.items?.map((item) => (
                      <div key={item.id} className="kds-item-row">
                        <span className="kds-qty mono">{item.quantity}×</span>
                        <span style={{ fontWeight: 700 }}>{item.item_name}</span>
                      </div>
                    ))}
                  </div>

                  {order.special_instructions && (
                    <div className="kds-instructions">
                      <div className="kds-instructions-label">Special Instructions</div>
                      <div>{order.special_instructions}</div>
                    </div>
                  )}

                  {order.status === 'New' && (
                    <button
                      type="button"
                      className="kds-action-btn prepare"
                      disabled={isUpdating || updatingOrderId !== null}
                      onClick={() => handleStatusChange(order, 'Preparing')}
                    >
                      <Flame size={18} />
                      <span>{isUpdating ? 'Starting...' : 'Start Preparing'}</span>
                    </button>
                  )}

                  {order.status === 'Preparing' && (
                    <button
                      type="button"
                      className="kds-action-btn ready"
                      disabled={isUpdating || updatingOrderId !== null}
                      onClick={() => handleStatusChange(order, 'Ready')}
                    >
                      <CheckCircle2 size={18} />
                      <span>{isUpdating ? 'Saving...' : 'Mark as Ready'}</span>
                    </button>
                  )}

                  {order.status === 'Ready' && (
                    <div
                      className="alert alert-success"
                      style={{ marginBottom: 0, textAlign: 'center', fontWeight: 700, padding: '10px 12px' }}
                    >
                      Ready for Pickup / Dispatch
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
