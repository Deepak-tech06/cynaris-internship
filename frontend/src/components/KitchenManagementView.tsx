import { CheckCircle2, Edit3, PlusCircle, RefreshCw, Store, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createKitchen, getAdminKitchens, updateKitchen } from '../api/client';
import type { Kitchen } from '../types';

interface KitchenManagementViewProps {
  onKitchensUpdated: () => void;
}

export function KitchenManagementView({ onKitchensUpdated }: KitchenManagementViewProps) {
  const [kitchens, setKitchens] = useState<Kitchen[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingKitchen, setEditingKitchen] = useState<Kitchen | null>(null);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmToggleKitchen, setConfirmToggleKitchen] = useState<Kitchen | null>(null);

  const loadKitchens = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminKitchens();
      setKitchens(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load kitchens.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKitchens();
  }, [loadKitchens]);

  const openCreateModal = () => {
    setEditingKitchen(null);
    setName('');
    setLocation('');
    setIsActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (kitchen: Kitchen) => {
    setEditingKitchen(kitchen);
    setName(kitchen.name);
    setLocation(kitchen.location);
    setIsActive(kitchen.is_active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const trimmedLocation = location.trim();
    if (!trimmedName || !trimmedLocation) {
      setFormError('Kitchen name and location are required.');
      return;
    }

    setSaving(true);
    try {
      if (editingKitchen) {
        const res = await updateKitchen(editingKitchen.id, {
          name: trimmedName,
          location: trimmedLocation,
          is_active: isActive,
        });
        setSuccessMessage(res.message);
      } else {
        const res = await createKitchen({
          name: trimmedName,
          location: trimmedLocation,
          is_active: isActive,
        });
        setSuccessMessage(res.message);
      }
      setModalOpen(false);
      await loadKitchens();
      onKitchensUpdated();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save kitchen.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (kitchen: Kitchen) => {
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await updateKitchen(kitchen.id, { is_active: !kitchen.is_active });
      setSuccessMessage(res.message);
      setConfirmToggleKitchen(null);
      await loadKitchens();
      onKitchensUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update kitchen status.');
      setConfirmToggleKitchen(null);
    }
  };

  return (
    <div>
      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Kitchen Locations</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
              Manage SpiceBox cloud kitchen locations and active routing availability.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn-ghost" onClick={loadKitchens} disabled={loading}>
              <RefreshCw size={15} />
              <span>Refresh</span>
            </button>
            <button type="button" className="btn-primary" onClick={openCreateModal}>
              <PlusCircle size={16} />
              <span>Add Kitchen</span>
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
                <th>ID</th>
                <th>Kitchen Name</th>
                <th>Location</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {kitchens.map((kitchen) => (
                <tr key={kitchen.id}>
                  <td className="mono" style={{ fontWeight: 700 }}>
                    #{kitchen.id}
                  </td>
                  <td style={{ fontWeight: 700 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Store size={15} style={{ color: 'var(--text-secondary)' }} />
                      <span>{kitchen.name}</span>
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{kitchen.location}</td>
                  <td>
                    <span className={`badge ${kitchen.is_active ? 'badge-ready' : 'badge-cancelled'}`}>
                      {kitchen.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => openEditModal(kitchen)}
                      >
                        <Edit3 size={14} />
                        <span>Edit</span>
                      </button>
                      {kitchen.is_active ? (
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => setConfirmToggleKitchen(kitchen)}
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => handleToggleActive(kitchen)}
                        >
                          Activate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && kitchens.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--text-secondary)' }}>
                    No kitchens configured yet.
                  </td>
                </tr>
              )}
              {loading && kitchens.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--text-secondary)' }}>
                    Loading kitchens...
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
              <h3 className="section-title">{editingKitchen ? 'Edit Kitchen' : 'Add Kitchen'}</h3>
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
                <label className="form-label" htmlFor="kitchen-name">
                  Kitchen Name
                </label>
                <input
                  id="kitchen-name"
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. SpiceBox Kitchen 4"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="kitchen-location">
                  Location
                </label>
                <input
                  id="kitchen-location"
                  type="text"
                  className="input"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Indiranagar Hub"
                  required
                />
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Active (available for order routing &amp; KDS)</span>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingKitchen ? 'Save Changes' : 'Create Kitchen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmToggleKitchen && (
        <div className="modal-backdrop" onClick={() => setConfirmToggleKitchen(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="section-title" style={{ marginBottom: 8 }}>Deactivate Kitchen?</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 18 }}>
              Deactivating <strong>{confirmToggleKitchen.name}</strong> will hide it from new order routing and kitchen display selection. Existing order records are preserved.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn-ghost" onClick={() => setConfirmToggleKitchen(null)}>
                Keep Active
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => handleToggleActive(confirmToggleKitchen)}
              >
                Confirm Deactivate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
