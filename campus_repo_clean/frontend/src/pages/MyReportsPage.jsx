import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Eye,
  Pencil,
  Trash2,
  Search,
  MapPin,
  Calendar,
  ArrowRight,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import ConfirmModal from '../components/ui/ConfirmModal';
import { TableSkeleton } from '../components/ui/Skeletons';
import { ItemStatusBadge, TypeBadge } from '../components/ui/StatusBadge';
import { itemsApi } from '../api/client';
import { ALLOWED_STATUS_TRANSITIONS, formatDate } from '../constants/campus';
import { useToast } from '../context/ToastContext';

export default function MyReportsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMyReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await itemsApi.mine({
        q: q.trim() || undefined,
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
      });
      setItems(res.data || []);
    } catch (err) {
      setError(err.userMessage || 'Unable to load your reports.');
    } finally {
      setLoading(false);
    }
  }, [q, typeFilter, statusFilter]);

  useEffect(() => {
    const t = setTimeout(loadMyReports, 150);
    return () => clearTimeout(t);
  }, [loadMyReports]);

  const handleStatusStep = async (itemId, nextStatus) => {
    try {
      await itemsApi.updateStatus(itemId, nextStatus);
      toast.success(`Item marked as ${nextStatus}.`);
      loadMyReports();
    } catch (err) {
      toast.error(err.userMessage || 'Failed to update status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await itemsApi.remove(deleteTarget.id);
      toast.success('Post deleted successfully.');
      setDeleteTarget(null);
      loadMyReports();
    } catch (err) {
      toast.error(err.userMessage || 'Failed to delete post.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppLayout title="My Reports">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">My Reported Items</h1>
            <p className="mt-1 text-sm text-slate-500">
              View, edit, advance status, or remove lost and found posts you created.
            </p>
          </div>
          <Link
            to="/report"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <PlusCircle className="h-4 w-4" />
            New Report
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter your reports..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="ALL">All Types</option>
            <option value="LOST">LOST</option>
            <option value="FOUND">FOUND</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="LOST">LOST</option>
            <option value="FOUND">FOUND</option>
            <option value="CLAIMED">CLAIMED</option>
            <option value="RETURNED">RETURNED</option>
          </select>
        </div>

        {loading ? (
          <TableSkeleton rows={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadMyReports} />
        ) : items.length === 0 ? (
          <EmptyState
            title="No reports found"
            description="You haven't posted any lost or found items matching these filters."
            action={
              <Link
                to="/report"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Post Your First Report
              </Link>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Item</th>
                    <th className="px-4 py-3.5">Type &amp; Status</th>
                    <th className="px-4 py-3.5">Location &amp; Date</th>
                    <th className="px-4 py-3.5">Claims</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => {
                    const nextOpts = ALLOWED_STATUS_TRANSITIONS[item.status] || [];
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-6 py-4">
                          <Link
                            to={`/items/${item.id}`}
                            className="font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {item.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500">{item.category}</p>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <TypeBadge type={item.type} />
                            <ItemStatusBadge status={item.status} />
                          </div>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-600">
                          <div className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            <span>{item.location}</span>
                          </div>
                          <div className="mt-1 flex items-center gap-1 text-slate-400">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{formatDate(item.event_date || item.created_at)}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {item.pending_claims_count > 0 ? (
                            <Link
                              to={`/items/${item.id}`}
                              className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20"
                            >
                              {item.pending_claims_count} pending
                            </Link>
                          ) : (
                            <span className="text-xs text-slate-400">None pending</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            {nextOpts[0] && (
                              <button
                                type="button"
                                onClick={() => handleStatusStep(item.id, nextOpts[0])}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                title={`Advance status to ${nextOpts[0]}`}
                              >
                                {nextOpts[0]}
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            )}
                            <Link
                              to={`/items/${item.id}`}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                            <Link
                              to={`/items/${item.id}/edit`}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                              title="Edit Item"
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Delete Item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title}"?`}
        description="This will permanently remove your report and any claims associated with it."
        confirmLabel="Delete Report"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}

