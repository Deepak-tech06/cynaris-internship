import {
  Calendar,
  CheckCircle2,
  IndianRupee,
  Package,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { getDailySalesReport } from '../api/client';
import type { DailySalesReport, Kitchen } from '../types';

interface SalesReportViewProps {
  kitchens: Kitchen[];
}

function getTodayKolkata(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function formatCurrency(value: number): string {
  return `₹${Number(value || 0).toFixed(2)}`;
}

export function SalesReportView({ kitchens }: SalesReportViewProps) {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayKolkata);
  const [selectedKitchenId, setSelectedKitchenId] = useState<string>('');
  const [report, setReport] = useState<DailySalesReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDailySalesReport({
        date: selectedDate,
        kitchen_id: selectedKitchenId || undefined,
      });
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load daily sales report.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, selectedKitchenId]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const summary = report?.summary ?? {
    total_sales: 0,
    completed_orders: 0,
    average_order_value: 0,
    total_items_sold: 0,
  };

  return (
    <div>
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Daily Sales Reports</h2>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
              Completed order sales summary in Asia/Kolkata timezone across SpiceBox kitchens.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={15} style={{ color: 'var(--text-secondary)' }} />
              <label htmlFor="report-date" style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                Date:
              </label>
              <input
                id="report-date"
                type="date"
                className="input"
                style={{ width: 'auto', padding: '7px 12px' }}
                value={selectedDate}
                max={getTodayKolkata()}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
              />
            </div>

            <button type="button" className="btn-ghost" onClick={loadReport} disabled={loading}>
              <RefreshCw size={15} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="filter-pills" style={{ marginBottom: 0 }} role="group" aria-label="Filter report by kitchen">
          <button
            type="button"
            className={`filter-pill ${selectedKitchenId === '' ? 'active' : ''}`}
            onClick={() => setSelectedKitchenId('')}
          >
            All Kitchens
          </button>
          {kitchens.map((k) => (
            <button
              key={k.id}
              type="button"
              className={`filter-pill ${selectedKitchenId === String(k.id) ? 'active' : ''}`}
              onClick={() => setSelectedKitchenId(String(k.id))}
            >
              {k.name}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <strong>Report Error:</strong> {error}
        </div>
      )}

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        <div className="card">
          <div>
            <div className="stat-label">Total Sales Amount</div>
            <div className="stat-value mono">{loading && !report ? '—' : formatCurrency(summary.total_sales)}</div>
          </div>
          <div className="stat-icon-box">
            <IndianRupee size={20} />
          </div>
        </div>

        <div className="card">
          <div>
            <div className="stat-label">Completed Orders</div>
            <div className="stat-value mono">{loading && !report ? '—' : summary.completed_orders}</div>
          </div>
          <div className="stat-icon-box">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="card">
          <div>
            <div className="stat-label">Average Order Value</div>
            <div className="stat-value mono">
              {loading && !report ? '—' : formatCurrency(summary.average_order_value)}
            </div>
          </div>
          <div className="stat-icon-box">
            <TrendingUp size={20} />
          </div>
        </div>

        <div className="card">
          <div>
            <div className="stat-label">Total Items Sold</div>
            <div className="stat-value mono">{loading && !report ? '—' : summary.total_items_sold}</div>
          </div>
          <div className="stat-icon-box">
            <Package size={20} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="section-header">
          <div>
            <h3 className="section-title">Kitchen-wise Sales Breakdown</h3>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
              Eligible completed orders for {report?.date ?? selectedDate} ({report?.timezone ?? 'Asia/Kolkata'}).
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Kitchen</th>
                <th style={{ textAlign: 'right' }}>Completed Orders</th>
                <th style={{ textAlign: 'right' }}>Items Sold</th>
                <th style={{ textAlign: 'right' }}>Total Sales</th>
              </tr>
            </thead>
            <tbody>
              {report?.breakdown.map((row) => (
                <tr key={row.kitchen_id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{row.kitchen_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.kitchen_location}</div>
                  </td>
                  <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                    {row.completed_orders}
                  </td>
                  <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                    {row.items_sold}
                  </td>
                  <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                    {formatCurrency(row.total_sales)}
                  </td>
                </tr>
              ))}
              {report && (
                <tr style={{ backgroundColor: 'var(--bg-elevated)', fontWeight: 800 }}>
                  <td>Overall</td>
                  <td className="mono" style={{ textAlign: 'right' }}>
                    {summary.completed_orders}
                  </td>
                  <td className="mono" style={{ textAlign: 'right' }}>
                    {summary.total_items_sold}
                  </td>
                  <td className="mono" style={{ textAlign: 'right' }}>
                    {formatCurrency(summary.total_sales)}
                  </td>
                </tr>
              )}
              {loading && !report && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                    Loading sales breakdown...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="section-header">
          <div>
            <h3 className="section-title">Completed Order Details</h3>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
              Only completed orders are included in daily sales totals.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
            <ShoppingBag size={15} />
            <span className="mono">{report?.orders.length ?? 0} orders</span>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Kitchen Location</th>
                <th>Order Date &amp; Time</th>
                <th>Source</th>
                <th>Order Type</th>
                <th style={{ textAlign: 'right' }}>Items</th>
                <th style={{ textAlign: 'right' }}>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {report?.orders.map((order) => {
                const orderType = order.table_number
                  ? `Table ${order.table_number}`
                  : order.delivery_details || '—';

                return (
                  <tr key={order.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>
                      {order.order_number}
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
                    <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      {new Date(order.created_at).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                      })}
                    </td>
                    <td>
                      <span className="kitchen-badge">{order.order_source}</span>
                    </td>
                    <td style={{ fontSize: 13 }}>{orderType}</td>
                    <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                      {order.items_count}
                    </td>
                    <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                      {formatCurrency(order.total_amount)}
                    </td>
                    <td>
                      <span className="badge badge-completed">{order.status}</span>
                    </td>
                  </tr>
                );
              })}

              {!loading && report && report.orders.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--text-secondary)' }}>
                    No completed orders found for {report.date}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
