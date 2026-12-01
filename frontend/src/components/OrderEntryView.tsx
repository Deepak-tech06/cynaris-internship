import {
  Check,
  Globe,
  Minus,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { createOrder } from '../api/client';
import type { Kitchen, MenuItem, Order, OrderSource } from '../types';

interface OrderEntryViewProps {
  kitchens: Kitchen[];
  menuItems: MenuItem[];
  onOrderCreated: (order: Order) => void;
  onGoToOrders: () => void;
}

interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

const ORDER_SOURCES: { value: OrderSource; label: string; icon: typeof Store }[] = [
  { value: 'Walk-in', label: 'Walk-in', icon: Store },
  { value: 'Phone', label: 'Phone', icon: Phone },
  { value: 'Online', label: 'Online', icon: Globe },
  { value: 'Other', label: 'Other', icon: ShoppingBag },
];

export function OrderEntryView({
  kitchens,
  menuItems,
  onOrderCreated,
  onGoToOrders,
}: OrderEntryViewProps) {
  const [kitchenId, setKitchenId] = useState<string>(kitchens[0]?.id ? String(kitchens[0].id) : '');
  const [orderSource, setOrderSource] = useState<OrderSource>('Walk-in');
  const [customerName, setCustomerName] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [deliveryDetails, setDeliveryDetails] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [menuSearch, setMenuSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  const effectiveKitchenId = kitchenId || (kitchens[0]?.id ? String(kitchens[0].id) : '');
  const selectedKitchen = kitchens.find((k) => String(k.id) === effectiveKitchenId);

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return menuItems;
    return menuItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q))
    );
  }, [menuItems, menuSearch]);

  const orderTotal = useMemo(() => {
    return cart.reduce((sum, entry) => sum + Number(entry.menuItem.price) * entry.quantity, 0);
  }, [cart]);

  const totalItemCount = useMemo(() => {
    return cart.reduce((count, entry) => count + entry.quantity, 0);
  }, [cart]);

  const addItem = (item: MenuItem) => {
    setError(null);
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItem.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItem.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
  };

  const updateQuantity = (menuItemId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.menuItem.id === menuItemId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const removeItem = (menuItemId: number) => {
    setCart((prev) => prev.filter((c) => c.menuItem.id !== menuItemId));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreatedOrder(null);

    if (!effectiveKitchenId) {
      setError('Please select a kitchen location.');
      return;
    }

    if (cart.length === 0) {
      setError('Please add at least one menu item to the order.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await createOrder({
        kitchen_id: Number(effectiveKitchenId),
        order_source: orderSource,
        customer_name: customerName.trim() || undefined,
        table_number: tableNumber.trim() || undefined,
        delivery_details: deliveryDetails.trim() || undefined,
        special_instructions: specialInstructions.trim() || undefined,
        items: cart.map((entry) => ({
          menu_item_id: entry.menuItem.id,
          quantity: entry.quantity,
        })),
      });

      setCreatedOrder(response.data);
      setCustomerName('');
      setTableNumber('');
      setDeliveryDetails('');
      setSpecialInstructions('');
      setCart([]);
      onOrderCreated(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {createdOrder && (
        <div
          className="alert alert-success"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <span>
            Order <strong className="mono">{createdOrder.order_number}</strong> created (Status:{' '}
            <strong>{createdOrder.status}</strong>) and routed to{' '}
            <strong>{createdOrder.kitchen?.name}</strong>. Total:{' '}
            <strong className="mono">₹{Number(createdOrder.total_amount).toFixed(2)}</strong>
          </span>
          <button type="button" className="btn-ghost" onClick={onGoToOrders}>
            View in Order List
          </button>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="order-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="section-header">
              <div>
                <h2 className="section-title">1. Kitchen Routing &amp; Source</h2>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
                  Order # auto-generated on submit • {new Date().toLocaleString()}
                </p>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label">
                Kitchen Location <span className="required-mark">*</span>
              </label>
              <div className="segmented-grid">
                {kitchens.map((k) => {
                  const isSelected = String(k.id) === effectiveKitchenId;
                  return (
                    <button
                      key={k.id}
                      type="button"
                      className={`choice-pill ${isSelected ? 'selected' : ''}`}
                      onClick={() => setKitchenId(String(k.id))}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                        }}
                      >
                        <span style={{ fontSize: 13, fontWeight: 700 }}>{k.name}</span>
                        {isSelected && <Check size={15} />}
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        {k.location}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label">
                Order Source <span className="required-mark">*</span>
              </label>
              <div className="segmented-grid-4">
                {ORDER_SOURCES.map(({ value, label, icon: Icon }) => {
                  const isSelected = orderSource === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      className={`source-pill ${isSelected ? 'selected' : ''}`}
                      onClick={() => setOrderSource(value)}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="customer-name">
                  Customer Name (Optional)
                </label>
                <input
                  id="customer-name"
                  type="text"
                  className="input"
                  placeholder="e.g., Aarav Sharma"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="table-number">
                  Table Number
                </label>
                <input
                  id="table-number"
                  type="text"
                  className="input"
                  placeholder="e.g., T-04 (if dine-in / pickup)"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                />
              </div>

              <div className="form-group full">
                <label className="form-label" htmlFor="delivery-details">
                  Delivery Details
                </label>
                <input
                  id="delivery-details"
                  type="text"
                  className="input"
                  placeholder="Address, landmark, or channel reference ID"
                  value={deliveryDetails}
                  onChange={(e) => setDeliveryDetails(e.target.value)}
                />
              </div>

              <div className="form-group full">
                <label className="form-label" htmlFor="special-instructions">
                  Special Instructions
                </label>
                <textarea
                  id="special-instructions"
                  className="textarea"
                  rows={2}
                  placeholder="e.g., Less spicy, extra raita, no onions"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="section-header">
              <div>
                <h2 className="section-title">2. Select Menu Items</h2>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
                  Tap any dish to add it to the order ticket.
                </p>
              </div>
              <div style={{ position: 'relative', minWidth: 220 }}>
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
                  placeholder="Search menu..."
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="menu-list">
              {filteredMenu.map((item) => {
                const inCart = cart.find((c) => c.menuItem.id === item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`menu-item-btn ${inCart ? 'in-cart' : ''}`}
                    onClick={() => addItem(item)}
                  >
                    <div>
                      <div className="menu-item-name">
                        {item.name}
                        {inCart && (
                          <span
                            className="badge badge-new mono"
                            style={{ marginLeft: 8, fontSize: 11, padding: '2px 7px' }}
                          >
                            ×{inCart.quantity}
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-secondary)',
                            marginTop: 3,
                          }}
                        >
                          {item.description}
                        </div>
                      )}
                    </div>
                    <div className="menu-item-price mono">₹{Number(item.price).toFixed(2)}</div>
                  </button>
                );
              })}
              {filteredMenu.length === 0 && (
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  No matching menu items found.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="card ticket-card">
          <div className="section-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Utensils size={17} />
              <h2 className="section-title">Order Ticket</h2>
            </div>
            <span className="badge badge-new mono">{totalItemCount} items</span>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-color)',
              fontSize: 12,
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>Target Kitchen</span>
            <strong>{selectedKitchen ? selectedKitchen.name : 'Select kitchen'}</strong>
          </div>

          {cart.length === 0 ? (
            <div
              style={{
                padding: '28px 16px',
                textAlign: 'center',
                borderRadius: 12,
                border: '1px dashed var(--border-strong)',
                color: 'var(--text-secondary)',
                fontSize: 13,
                margin: '12px 0',
              }}
            >
              Click items from the menu to build this order ticket.
            </div>
          ) : (
            <div className="cart-list">
              {cart.map((entry) => {
                const subtotal = Number(entry.menuItem.price) * entry.quantity;
                return (
                  <div key={entry.menuItem.id} className="cart-row">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{entry.menuItem.name}</div>
                      <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        ₹{Number(entry.menuItem.price).toFixed(2)} × {entry.quantity} = ₹
                        {subtotal.toFixed(2)}
                      </div>
                    </div>

                    <div className="qty-controls">
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label={`Decrease ${entry.menuItem.name}`}
                        onClick={() => updateQuantity(entry.menuItem.id, -1)}
                      >
                        <Minus size={14} />
                      </button>
                      <span
                        className="mono"
                        style={{ minWidth: 24, textAlign: 'center', fontWeight: 700 }}
                      >
                        {entry.quantity}
                      </span>
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label={`Increase ${entry.menuItem.name}`}
                        onClick={() => updateQuantity(entry.menuItem.id, 1)}
                      >
                        <Plus size={14} />
                      </button>
                      <button
                        type="button"
                        className="qty-btn"
                        aria-label={`Remove ${entry.menuItem.name}`}
                        onClick={() => removeItem(entry.menuItem.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="total-bar">
            <span>Grand Total</span>
            <span className="mono">₹{orderTotal.toFixed(2)}</span>
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ width: '100%', marginTop: 16, padding: '12px 18px' }}
            disabled={submitting || cart.length === 0}
          >
            {submitting ? 'Submitting & Routing...' : 'Create & Route Order'}
          </button>
        </div>
      </form>
    </div>
  );
}
