import { ArrowRight, ChefHat, Clock, PlusCircle, RefreshCw, ShoppingBag } from 'lucide-react';
import type { DashboardSummary } from '../types';

interface DashboardViewProps {
  summary: DashboardSummary | null;
  loading: boolean;
  onRefresh: () => void;
  onCreateOrder: () => void;
  onViewOrdersByKitchen: (kitchenId: number) => void;
}

export function DashboardView({
  summary,
  loading,
  onRefresh,
  onCreateOrder,
  onViewOrdersByKitchen,
}: DashboardViewProps) {
  return (
    <div>
      <div className="hero-strip">
        <div>
          <h2 className="hero-title">Kitchen Operations Hub</h2>
          <p className="hero-subtitle">
            Enter incoming orders and route them to SpiceBox kitchen locations in real time.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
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

      <div className="stats-grid">
        <div className="card">
          <div>
            <div className="stat-label">Total Orders Today</div>
            <div className="stat-value mono">{summary ? summary.total_orders_today : '—'}</div>
          </div>
          <div className="stat-icon-box">
            <ShoppingBag size={20} />
          </div>
        </div>

        <div className="card">
          <div>
            <div className="stat-label">Pending Orders (New)</div>
            <div className="stat-value mono">{summary ? summary.pending_orders : '—'}</div>
          </div>
          <div className="stat-icon-box">
            <Clock size={20} />
          </div>
        </div>

        <div className="card">
          <div>
            <div className="stat-label">Active Kitchens</div>
            <div className="stat-value mono">{summary ? summary.active_kitchens : '—'}</div>
          </div>
          <div className="stat-icon-box">
            <ChefHat size={20} />
          </div>
        </div>
      </div>

      <div className="section-header" style={{ marginTop: 8 }}>
        <div>
          <h3 className="section-title">Kitchen Routing Locations</h3>
          <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
            Live order distribution across all three SpiceBox kitchens.
          </p>
        </div>
      </div>

      <div className="kitchen-grid">
        {summary?.kitchens.map((kitchen) => (
          <div key={kitchen.id} className="kitchen-card">
            <div className="kitchen-card-top">
              <div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{kitchen.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {kitchen.location}
                </div>
              </div>
              <span className="kitchen-badge mono">#{kitchen.id}</span>
            </div>

            <div className="kitchen-metrics">
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  TODAY
                </div>
                <div className="mono" style={{ fontSize: 22, fontWeight: 800, marginTop: 2 }}>
                  {kitchen.orders_today_count ?? 0}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>
                  NEW / PREP / READY
                </div>
                <div style={{ marginTop: 4, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="badge badge-new mono">{kitchen.pending_orders_count ?? 0}</span>
                  <span className="badge badge-preparing mono">{kitchen.preparing_orders_count ?? 0}</span>
                  <span className="badge badge-ready mono">{kitchen.ready_orders_count ?? 0}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn-ghost"
              style={{ justifyContent: 'space-between', width: '100%' }}
              onClick={() => onViewOrdersByKitchen(kitchen.id)}
            >
              <span>View Routed Orders</span>
              <ArrowRight size={15} />
            </button>
          </div>
        ))}

        {!summary && (
          <div className="card" style={{ gridColumn: '1 / -1', color: 'var(--text-secondary)' }}>
            Loading kitchen routing summary...
          </div>
        )}
      </div>
    </div>
  );
}
