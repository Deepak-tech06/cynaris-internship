import { CheckCircle2, Eye, PlusCircle, RefreshCw, Search, Wifi, X } from 'lucide-react';
import { useState } from 'react';
import { updateOrderStatus } from '../api/client';
import type { Kitchen, Order, OrderStatus } from '../types';

interface OrderListViewProps {
  orders: Order[];
  kitchens: Kitchen[];
  loading: boolean;
  kitchenFilter: string;
  statusFilter: string;
  searchFilter: string;
  onKitchenFilterChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onSearchFilterChange: (value: string) => void;
  onRefresh: () => void;
  onCreateOrder: () => void;
}

const ORDER_STATUSES = ['New', 'Preparing', 'Ready', 'Completed', 'Cancelled'];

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

export function OrderListView({
  orders,
  kitchens,
  loading,
  kitchenFilter,
  statusFilter,
  searchFilter,
  onKitchenFilterChange,
  onStatusFilterChange,
  onSearchFilterChange,
  onRefresh,
  onCreateOrder,
}: OrderListViewProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [completingOrderId, setCompletingOrderId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const selectedOrder = selectedOrderId ? orders.find((o) => o.id === selectedOrderId) ?? null : null;

  const handleMarkCompleted = async (orderId: number) => {
    if (completingOrderId !== null) return;
    setActionError(null);
    setCompletingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, 'Completed');
      onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to mark order as Completed.');
    } finally {
      setCompletingOrderId(null);
    }
  };

  return (
    <div>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Admin Order List</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
              All orders stored in MySQL and routed to their assigned kitchen location.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className="kds-conn-pill connected" title="Auto-refreshing every 2 seconds">
              <span className="kds-conn-dot" />
              <Wifi size={13} />
              <span>Live • 2s</span>
            </span>
            <button type="button" className="btn-ghost" onClick={onRefresh} disabled={loading}>
              <RefreshCw size={15} />
              <span>Refresh</span>
            </button>
            <button type="button" className="btn-primary" onClick={onCreateOrder}>
              <PlusCircle size={16} />
              <span>New Order</span>
            </button>
          </div>
        </div>

        <div className="filter-pills" role="group" aria-label="Filter by kitchen location">
          <button
            type="button"
            className={`filter-pill ${kitchenFilter === '' ? 'active' : ''}`}
            onClick={() => onKitchenFilterChange('')}
          >
            All Kitchens
          </button>
          {kitchens.map((k) => (
            <button
              key={k.id}
              type="button"
              className={`filter-pill ${kitchenFilter === String(k.id) ? 'active' : ''}`}
              onClick={() => onKitchenFilterChange(String(k.id))}
            >
              {k.name}
            </button>
          ))}
        </div>

        <div className="filters-bar">
          <select
            aria-label="Filter by order status"
            className="select"
            style={{ width: 'auto', minWidth: 160 }}
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-secondary)',
              }}
            />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: 34 }}
              placeholder="Search by order # or customer..."
              value={searchFilter}
              onChange={(e) => onSearchFilterChange(e.target.value)}
            />
          </div>
        </div>

        {actionError && (
          <div className="alert alert-error" role="alert">
            {actionError}
          </div>
        )}

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Order Time</th>
                <th>Kitchen Location</th>
                <th>Source</th>
                <th>Total</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="mono" style={{ fontWeight: 700 }}>
                    {order.order_number}
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                    {new Date(order.created_at).toLocaleString()}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>
                      {order.kitchen?.name ?? `Kitchen #${order.kitchen_id}`}
                    </div>
                    {order.kitchen?.location && (
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {order.kitchen.location}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="kitchen-badge">{order.order_source}</span>
                  </td>
                  <td className="mono" style={{ fontWeight: 700 }}>
                    ₹{Number(order.total_amount).toFixed(2)}
                  </td>
                  <td>
                    <span className={getStatusBadgeClass(order.status)}>{order.status}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                      {order.status === 'Ready' && (
                        <button
                          type="button"
                          className="btn-ghost"
                          disabled={completingOrderId === order.id}
                          onClick={() => handleMarkCompleted(order.id)}
                          title="Mark order as Completed"
                        >
                          <CheckCircle2 size={14} />
                          <span>{completingOrderId === order.id ? 'Saving...' : 'Complete'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => setSelectedOrderId(order.id)}
                      >
                        <Eye size={14} />
                        <span>Details</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && orders.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: 28 }}
                  >
                    No orders match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div className="modal-backdrop" onClick={() => setSelectedOrderId(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="section-header">
              <div>
                <h3 className="section-title mono">{selectedOrder.order_number}</h3>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {new Date(selectedOrder.created_at).toLocaleString()}
                </div>
              </div>
              <button
                type="button"
                className="btn-ghost"
                aria-label="Close order details"
                onClick={() => setSelectedOrderId(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
                marginBottom: 16,
                padding: 14,
                borderRadius: 12,
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-color)',
                fontSize: 13,
              }}
            >
              <div>
                <div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>KITCHEN ASSIGNED</div>
                <div style={{ fontWeight: 700, marginTop: 2 }}>{selectedOrder.kitchen?.name}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>STATUS / SOURCE</div>
                <div style={{ fontWeight: 700, marginTop: 2 }}>
                  {selectedOrder.status} • {selectedOrder.order_source}
                </div>
              </div>
              <div>
                <div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>CUSTOMER</div>
                <div style={{ marginTop: 2 }}>{selectedOrder.customer_name || '—'}</div>
              </div>
              <div>
                <div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>TABLE / DELIVERY</div>
                <div style={{ marginTop: 2 }}>
                  {selectedOrder.table_number || selectedOrder.delivery_details || '—'}
                </div>
              </div>
              {selectedOrder.special_instructions && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>
                    SPECIAL INSTRUCTIONS
                  </div>
                  <div style={{ marginTop: 2 }}>{selectedOrder.special_instructions}</div>
                </div>
              )}
            </div>

            {actionError && (
          <div className="alert alert-error" role="alert">
            {actionError}
          </div>
        )}

        <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items?.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600 }}>{item.item_name}</td>
                      <td className="mono">{item.quantity}</td>
                      <td className="mono">₹{Number(item.unit_price).toFixed(2)}</td>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        ₹{Number(item.subtotal).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="total-bar">
              <span>Order Total</span>
              <span className="mono">₹{Number(selectedOrder.total_amount).toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
