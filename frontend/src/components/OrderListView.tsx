import { Ban, CheckCircle2, Edit3, Eye, History, PlusCircle, RefreshCw, Search, Wifi, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { cancelOrder, getOrderHistory, updateOrderDetails, updateOrderStatus } from '../api/client';
import type { Kitchen, Order, OrderStatus, OrderStatusHistoryEntry } from '../types';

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
  const [modalMessage, setModalMessage] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [editingDetails, setEditingDetails] = useState(false);
  const [editCustomer, setEditCustomer] = useState('');
  const [editTable, setEditTable] = useState('');
  const [editDelivery, setEditDelivery] = useState('');
  const [editInstructions, setEditInstructions] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const [history, setHistory] = useState<OrderStatusHistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const selectedOrder = selectedOrderId ? orders.find((o) => o.id === selectedOrderId) ?? null : null;

  useEffect(() => {
    if (!selectedOrderId) {
      setHistory([]);
      setEditingDetails(false);
      setConfirmCancel(false);
      setModalMessage(null);
      setModalError(null);
      return;
    }

    let cancelled = false;
    setLoadingHistory(true);
    getOrderHistory(selectedOrderId)
      .then((entries) => {
        if (!cancelled) setHistory(entries);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedOrderId, selectedOrder?.status]);

  const startEditingOrder = (order: Order) => {
    setEditCustomer(order.customer_name ?? '');
    setEditTable(order.table_number ?? '');
    setEditDelivery(order.delivery_details ?? '');
    setEditInstructions(order.special_instructions ?? '');
    setModalError(null);
    setModalMessage(null);
    setEditingDetails(true);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || savingEdit) return;
    setModalError(null);
    setModalMessage(null);
    setSavingEdit(true);
    try {
      const res = await updateOrderDetails(selectedOrder.id, {
        customer_name: editCustomer.trim() || null,
        table_number: editTable.trim() || null,
        delivery_details: editDelivery.trim() || null,
        special_instructions: editInstructions.trim() || null,
      });
      setModalMessage(res.message);
      setEditingDetails(false);
      onRefresh();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to update order details.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!selectedOrder || cancelling) return;
    setModalError(null);
    setModalMessage(null);
    setCancelling(true);
    try {
      const res = await cancelOrder(selectedOrder.id);
      setModalMessage(res.message);
      setConfirmCancel(false);
      onRefresh();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to cancel order.');
      setConfirmCancel(false);
    } finally {
      setCancelling(false);
    }
  };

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

            {modalError && (
              <div className="alert alert-error" style={{ marginTop: 14, marginBottom: 0 }}>
                {modalError}
              </div>
            )}

            {modalMessage && (
              <div className="alert alert-success" style={{ marginTop: 14, marginBottom: 0 }}>
                {modalMessage}
              </div>
            )}

            {!['Completed', 'Cancelled'].includes(selectedOrder.status) && !editingDetails && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => startEditingOrder(selectedOrder)}
                >
                  <Edit3 size={14} />
                  <span>Edit Details</span>
                </button>
                {!confirmCancel ? (
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setConfirmCancel(true)}
                  >
                    <Ban size={14} />
                    <span>Cancel Order</span>
                  </button>
                ) : (
                  <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--danger-text)' }}>
                      Confirm cancellation?
                    </span>
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={cancelling}
                      onClick={handleCancelOrder}
                    >
                      {cancelling ? 'Cancelling...' : 'Yes, Cancel Order'}
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => setConfirmCancel(false)}
                    >
                      Keep Order
                    </button>
                  </div>
                )}
              </div>
            )}

            {editingDetails && (
              <form
                onSubmit={handleSaveEdit}
                style={{
                  marginTop: 16,
                  padding: 14,
                  borderRadius: 12,
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13 }}>Edit Order Details</div>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-customer">Customer Name</label>
                    <input
                      id="edit-customer"
                      type="text"
                      className="input"
                      value={editCustomer}
                      onChange={(e) => setEditCustomer(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-table">Table Number</label>
                    <input
                      id="edit-table"
                      type="text"
                      className="input"
                      value={editTable}
                      onChange={(e) => setEditTable(e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-delivery">Delivery Details</label>
                  <input
                    id="edit-delivery"
                    type="text"
                    className="input"
                    value={editDelivery}
                    onChange={(e) => setEditDelivery(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-instructions">Special Instructions</label>
                  <textarea
                    id="edit-instructions"
                    className="textarea"
                    rows={2}
                    value={editInstructions}
                    onChange={(e) => setEditInstructions(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="btn-ghost" onClick={() => setEditingDetails(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary" disabled={savingEdit}>
                    {savingEdit ? 'Saving...' : 'Save Details'}
                  </button>
                </div>
              </form>
            )}

            <div style={{ marginTop: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
                <History size={14} />
                <span>STATUS HISTORY</span>
              </div>
              {loadingHistory ? (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Loading history...</div>
              ) : history.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>No status changes recorded yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {history.map((entry) => {
                    const actor = entry.changed_by_user ?? entry.changedBy;
                    return (
                      <div
                        key={entry.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 10,
                          fontSize: 12,
                          padding: '8px 10px',
                          borderRadius: 8,
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <span>
                          <strong>{entry.previous_status}</strong> → <strong>{entry.new_status}</strong>
                          {actor ? ` by ${actor.name}` : ''}
                        </span>
                        <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                          {new Date(entry.changed_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
