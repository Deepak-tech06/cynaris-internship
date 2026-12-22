import { CheckCircle2, Edit3, PlusCircle, RefreshCw, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  createMenuItem,
  deleteMenuItem,
  getAdminMenuItems,
  updateMenuItem,
} from '../api/client';
import type { MenuItem } from '../types';

interface MenuManagementViewProps {
  onMenuItemsUpdated: () => void;
}

export function MenuManagementView({ onMenuItemsUpdated }: MenuManagementViewProps) {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmDeleteItem, setConfirmDeleteItem] = useState<MenuItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminMenuItems();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load menu items.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const openCreateModal = () => {
    setEditingItem(null);
    setName('');
    setDescription('');
    setPrice('');
    setIsAvailable(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setName(item.name);
    setDescription(item.description ?? '');
    setPrice(String(Number(item.price).toFixed(2)));
    setIsAvailable(item.is_available);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const numericPrice = Number(price);
    if (!trimmedName) {
      setFormError('Item name is required.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError('Price must be greater than 0.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        description: description.trim() || null,
        price: numericPrice,
        is_available: isAvailable,
      };
      if (editingItem) {
        const res = await updateMenuItem(editingItem.id, payload);
        setSuccessMessage(res.message);
      } else {
        const res = await createMenuItem(payload);
        setSuccessMessage(res.message);
      }
      setModalOpen(false);
      await loadItems();
      onMenuItemsUpdated();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save menu item.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await updateMenuItem(item.id, { is_available: !item.is_available });
      setSuccessMessage(res.message);
      await loadItems();
      onMenuItemsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update availability.');
    }
  };

  const handleDelete = async (item: MenuItem) => {
    if (deleting) return;
    setError(null);
    setSuccessMessage(null);
    setDeleting(true);
    try {
      const res = await deleteMenuItem(item.id);
      setSuccessMessage(res.message);
      setConfirmDeleteItem(null);
      await loadItems();
      onMenuItemsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete menu item.');
      setConfirmDeleteItem(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Menu Management</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
              Add dishes, update prices, or toggle availability for order entry.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn-ghost" onClick={loadItems} disabled={loading}>
              <RefreshCw size={15} />
              <span>Refresh</span>
            </button>
            <button type="button" className="btn-primary" onClick={openCreateModal}>
              <PlusCircle size={16} />
              <span>Add Menu Item</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="alert alert-success" role="status" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Description</th>
                <th style={{ textAlign: 'right' }}>Price</th>
                <th>Availability</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 700 }}>{item.name}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 13, maxWidth: 320 }}>
                    {item.description || '—'}
                  </td>
                  <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                    ₹{Number(item.price).toFixed(2)}
                  </td>
                  <td>
                    <span className={`badge ${item.is_available ? 'badge-ready' : 'badge-cancelled'}`}>
                      {item.is_available ? 'Available' : 'Unavailable'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => handleToggleAvailability(item)}
                      >
                        {item.is_available ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => openEditModal(item)}
                      >
                        <Edit3 size={14} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => setConfirmDeleteItem(item)}
                        title="Delete menu item"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--text-secondary)' }}>
                    No menu items found.
                  </td>
                </tr>
              )}
              {loading && items.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--text-secondary)' }}>
                    Loading menu items...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="section-header">
              <h3 className="section-title">{editingItem ? 'Edit Menu Item' : 'Add Menu Item'}</h3>
              <button
                type="button"
                className="btn-ghost"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {formError && <div className="alert alert-error">{formError}</div>}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="menu-item-name">
                  Item Name
                </label>
                <input
                  id="menu-item-name"
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Tandoori Roti"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="menu-item-desc">
                  Description
                </label>
                <textarea
                  id="menu-item-desc"
                  className="textarea"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="menu-item-price">
                  Price (₹)
                </label>
                <input
                  id="menu-item-price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="input"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="199.00"
                  required
                />
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                />
                <span>Available for ordering</span>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDeleteItem && (
        <div className="modal-backdrop" onClick={() => setConfirmDeleteItem(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="section-title" style={{ marginBottom: 8 }}>Delete Menu Item?</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 18 }}>
              Are you sure you want to delete <strong>{confirmDeleteItem.name}</strong>? Items referenced by past orders cannot be deleted and should be disabled instead.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn-ghost" onClick={() => setConfirmDeleteItem(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={deleting}
                onClick={() => handleDelete(confirmDeleteItem)}
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
