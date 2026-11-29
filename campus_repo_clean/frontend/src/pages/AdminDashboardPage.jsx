import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Package,
  ClipboardCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Trash2,
  ArrowRight,
  ExternalLink,
  Search,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import ErrorState from '../components/ui/ErrorState';
import ConfirmModal from '../components/ui/ConfirmModal';
import { StatCardSkeleton, TableSkeleton } from '../components/ui/Skeletons';
import {
  ClaimStatusBadge,
  ItemStatusBadge,
  ReportStatusBadge,
  RoleBadge,
  TypeBadge,
} from '../components/ui/StatusBadge';
import { adminApi } from '../api/client';
import { ALLOWED_STATUS_TRANSITIONS, formatDate } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'claims', label: 'Claims Review' },
  { id: 'items', label: 'Items Management' },
  { id: 'reports', label: 'Moderation Reports' },
  { id: 'users', label: 'Users' },
];

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [claims, setClaims] = useState([]);
  const [items, setItems] = useState([]);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);

  const [claimStatusFilter, setClaimStatusFilter] = useState('ALL');
  const [reportStatusFilter, setReportStatusFilter] = useState('ALL');
  const [itemSearch, setItemSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ovRes, clRes, itRes, rpRes, usRes] = await Promise.all([
        adminApi.overview(),
        adminApi.claims(),
        adminApi.items(),
        adminApi.reports(),
        adminApi.users(),
      ]);
      setOverview(ovRes.data);
      setClaims(clRes.data || []);
      setItems(itRes.data || []);
      setReports(rpRes.data || []);
      setUsers(usRes.data || []);
    } catch (err) {
      setError(err.userMessage || 'Unable to load admin panel.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleReviewClaim = async (claimId, decision) => {
    setBusyId(`claim-${claimId}`);
    try {
      await adminApi.reviewClaim(claimId, decision);
      toast.success(`Claim ${decision.toLowerCase()}.`);
      await loadAllAdminData();
    } catch (err) {
      toast.error(err.userMessage || 'Unable to review claim.');
    } finally {
      setBusyId(null);
    }
  };

  const handleItemStatus = async (itemId, targetStatus) => {
    setBusyId(`item-${itemId}`);
    try {
      await adminApi.updateItemStatus(itemId, targetStatus);
      toast.success(`Item status updated to ${targetStatus}.`);
      await loadAllAdminData();
    } catch (err) {
      toast.error(err.userMessage || 'Unable to update item status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteItem = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteItem(deleteTarget.id);
      toast.success('Item deleted by administrator.');
      setDeleteTarget(null);
      await loadAllAdminData();
    } catch (err) {
      toast.error(err.userMessage || 'Unable to delete item.');
    } finally {
      setDeleting(false);
    }
  };

  const handleResolveReport = async (reportId, status) => {
    setBusyId(`report-${reportId}`);
    try {
      await adminApi.resolveReport(reportId, status);
      toast.success(`Report marked as ${status}.`);
      await loadAllAdminData();
    } catch (err) {
      toast.error(err.userMessage || 'Unable to update report.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleToggle = async (targetUser) => {
    const nextRole = targetUser.role === 'ADMIN' ? 'STUDENT' : 'ADMIN';
    setBusyId(`user-${targetUser.id}`);
    try {
      await adminApi.updateUserRole(targetUser.id, nextRole);
      toast.success(`${targetUser.name} is now ${nextRole}.`);
      await loadAllAdminData();
    } catch (err) {
      toast.error(err.userMessage || 'Unable to update user role.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredClaims =
    claimStatusFilter === 'ALL' ? claims : claims.filter((c) => c.status === claimStatusFilter);

  const filteredReports =
    reportStatusFilter === 'ALL' ? reports : reports.filter((r) => r.status === reportStatusFilter);

  const filteredItems = itemSearch.trim()
    ? items.filter(
        (i) =>
          i.title.toLowerCase().includes(itemSearch.toLowerCase()) ||
          i.location.toLowerCase().includes(itemSearch.toLowerCase()) ||
          i.reported_by.toLowerCase().includes(itemSearch.toLowerCase())
      )
    : items;

  return (
    <AppLayout title="Admin Panel">
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Proctor &amp; Administration
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            CampusFind Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review ownership claims, moderate flagged posts, and manage campus listings and users.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
              {tab.id === 'claims' && overview?.claims?.pending_claims > 0 && (
                <span className="ml-2 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-slate-900">
                  {overview.claims.pending_claims}
                </span>
              )}
              {tab.id === 'reports' && overview?.reports?.open_reports > 0 && (
                <span className="ml-2 rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  {overview.reports.open_reports}
                </span>
              )}
            </button>
          ))}
        </div>

        {error ? (
          <ErrorState message={error} onRetry={loadAllAdminData} />
        ) : loading ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <StatCardSkeleton key={i} />
              ))}
            </div>
            <TableSkeleton rows={5} />
          </div>
        ) : (
          <>
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && overview && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">Total Items</span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <Package className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900">
                      {overview.items.total_items}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {overview.items.lost_count} Lost · {overview.items.found_count} Found ·{' '}
                      {overview.items.returned_count} Returned
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">Pending Claims</span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                        <ClipboardCheck className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900">
                      {overview.claims.pending_claims}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {overview.claims.approved_claims} approved · {overview.claims.rejected_claims} rejected
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">Open Reports</span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                        <ShieldAlert className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900">
                      {overview.reports.open_reports}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {overview.reports.resolved_reports} resolved moderation flags
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">Registered Users</span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <Users className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900">
                      {overview.users.total_users}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {overview.users.student_count} students · {overview.users.admin_count} admins
                    </p>
                  </div>
                </div>

                {/* Recent Items Summary */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                    <h2 className="text-base font-semibold text-slate-900">Latest Campus Posts</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('items')}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Manage all items →
                    </button>
                  </div>
                  <div className="mt-3 divide-y divide-slate-100">
                    {overview.recentItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div>
                          <Link
                            to={`/items/${item.id}`}
                            className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {item.title}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {item.category} · {item.location} · by {item.reported_by}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <TypeBadge type={item.type} />
                          <ItemStatusBadge status={item.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* CLAIMS REVIEW TAB */}
            {activeTab === 'claims' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setClaimStatusFilter(s)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                        claimStatusFilter === s
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                {filteredClaims.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                    No claims in this category.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredClaims.map((claim) => (
                      <div
                        key={claim.id}
                        className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <ClaimStatusBadge status={claim.status} />
                              <Link
                                to={`/items/${claim.item_id}`}
                                className="inline-flex items-center gap-1 text-base font-semibold text-slate-900 hover:text-indigo-600"
                              >
                                {claim.item_title}
                                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                              </Link>
                              <ItemStatusBadge status={claim.item_status} />
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              Claimant: <span className="font-medium text-slate-700">{claim.claimant_name}</span> ({claim.claimant_email}) · Item Owner: {claim.item_owner_name} · {formatDate(claim.created_at)}
                            </p>
                          </div>

                          {claim.status === 'PENDING' && (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={busyId === `claim-${claim.id}`}
                                onClick={() => handleReviewClaim(claim.id, 'REJECTED')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                              >
                                <XCircle className="h-4 w-4" />
                                Reject
                              </button>
                              <button
                                type="button"
                                disabled={busyId === `claim-${claim.id}`}
                                onClick={() => handleReviewClaim(claim.id, 'APPROVED')}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                Approve Claim
                              </button>
                            </div>
                          )}
                        </div>

                        <p className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm text-slate-700">
                          {claim.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ITEMS MANAGEMENT TAB */}
            {activeTab === 'items' && (
              <div className="space-y-4">
                <div className="relative max-w-md">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    placeholder="Search items by title, location, or reporter..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-6 py-3.5">Item</th>
                          <th className="px-4 py-3.5">Reporter</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5">Flags</th>
                          <th className="px-6 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredItems.map((item) => {
                          const nextOpts = ALLOWED_STATUS_TRANSITIONS[item.status] || [];
                          return (
                            <tr key={item.id} className="hover:bg-slate-50/60">
                              <td className="px-6 py-4">
                                <Link
                                  to={`/items/${item.id}`}
                                  className="font-semibold text-slate-900 hover:text-indigo-600"
                                >
                                  {item.title}
                                </Link>
                                <p className="text-xs text-slate-500">
                                  {item.category} · {item.location}
                                </p>
                              </td>
                              <td className="px-4 py-4 text-xs text-slate-600">
                                <p className="font-medium text-slate-800">{item.reported_by}</p>
                                <p className="text-slate-400">{formatDate(item.created_at)}</p>
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex flex-wrap gap-1.5">
                                  <TypeBadge type={item.type} />
                                  <ItemStatusBadge status={item.status} />
                                </div>
                              </td>
                              <td className="px-4 py-4 text-xs">
                                {item.open_reports_count > 0 ? (
                                  <span className="rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                                    {item.open_reports_count} open report
                                  </span>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center justify-end gap-2">
                                  {nextOpts[0] && (
                                    <button
                                      type="button"
                                      disabled={busyId === `item-${item.id}`}
                                      onClick={() => handleItemStatus(item.id, nextOpts[0])}
                                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                    >
                                      {nextOpts[0]}
                                      <ArrowRight className="h-3 w-3" />
                                    </button>
                                  )}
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
              </div>
            )}

            {/* REPORTS MODERATION TAB */}
            {activeTab === 'reports' && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {['ALL', 'OPEN', 'RESOLVED'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setReportStatusFilter(s)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                        reportStatusFilter === s
                          ? 'bg-slate-900 text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>

                {filteredReports.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                    No moderation reports found.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredReports.map((rep) => (
                      <div
                        key={rep.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <ReportStatusBadge status={rep.status} />
                            <Link
                              to={`/items/${rep.item_id}`}
                              className="inline-flex items-center gap-1 text-base font-semibold text-slate-900 hover:text-indigo-600"
                            >
                              {rep.item_title}
                              <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                            </Link>
                          </div>
                          <p className="text-sm text-slate-700">{rep.reason}</p>
                          <p className="text-xs text-slate-500">
                            Flagged by {rep.reported_by} ({rep.reporter_email}) · {formatDate(rep.created_at)}
                          </p>
                        </div>

                        <div className="shrink-0">
                          {rep.status === 'OPEN' ? (
                            <button
                              type="button"
                              disabled={busyId === `report-${rep.id}`}
                              onClick={() => handleResolveReport(rep.id, 'RESOLVED')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              Mark Resolved
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === `report-${rep.id}`}
                              onClick={() => handleResolveReport(rep.id, 'OPEN')}
                              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              Reopen
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* USERS TAB */}
            {activeTab === 'users' && (
              <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-3.5">User</th>
                        <th className="px-4 py-3.5">Role</th>
                        <th className="px-4 py-3.5">Activity</th>
                        <th className="px-4 py-3.5">Joined</th>
                        <th className="px-6 py-3.5 text-right">Role Access</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((u) => {
                        const isSelf = currentUser?.id === u.id;
                        return (
                          <tr key={u.id} className="hover:bg-slate-50/60">
                            <td className="px-6 py-4">
                              <p className="font-semibold text-slate-900">{u.name}</p>
                              <p className="text-xs text-slate-500">{u.email}</p>
                            </td>
                            <td className="px-4 py-4">
                              <RoleBadge role={u.role} />
                            </td>
                            <td className="px-4 py-4 text-xs text-slate-600">
                              {u.items_count} posts · {u.claims_count} claims
                            </td>
                            <td className="px-4 py-4 text-xs text-slate-500">
                              {formatDate(u.created_at)}
                            </td>
                            <td className="px-6 py-4 text-right">
                              {isSelf ? (
                                <span className="text-xs font-medium text-slate-400">Current Admin</span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyId === `user-${u.id}`}
                                  onClick={() => handleRoleToggle(u)}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                >
                                  {u.role === 'ADMIN' ? 'Set STUDENT' : 'Promote ADMIN'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title}"?`}
        description="As an administrator, this will permanently delete the listing and clear it from search results."
        confirmLabel="Delete Listing"
        loading={deleting}
        onConfirm={handleDeleteItem}
        onCancel={() => setDeleteTarget(null)}
      />
    </AppLayout>
  );
}

