import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BadgeCheck,
  FolderKanban,
  ClipboardCheck,
  PlusCircle,
  Search,
  ArrowRight,
  Clock,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import ItemCard from '../components/ui/ItemCard';
import { ItemCardSkeleton, StatCardSkeleton } from '../components/ui/Skeletons';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import { ClaimStatusBadge, ItemStatusBadge } from '../components/ui/StatusBadge';
import { itemsApi, claimsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../constants/campus';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [myItems, setMyItems] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, myItemsRes, myClaimsRes, recentRes] = await Promise.all([
        itemsApi.stats(),
        itemsApi.mine({ limit: 50 }),
        claimsApi.mine(),
        itemsApi.search({ limit: 6, sort: 'newest' }),
      ]);
      setStats(statsRes.data);
      setMyItems(myItemsRes.data || []);
      setMyClaims(myClaimsRes.data || []);
      setRecentItems(recentRes.data || []);
    } catch (err) {
      setError(err.userMessage || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const pendingClaimsCount = myClaims.filter((c) => c.status === 'PENDING').length;

  return (
    <AppLayout title="Dashboard">
      <div className="space-y-8">
        {/* Welcome Banner */}
        <section className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Student Workspace
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Welcome back, {user?.name?.split(' ')[0] || 'Student'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Monitor campus lost &amp; found listings, manage your reports, and track claim approvals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/report?type=LOST"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <PlusCircle className="h-4 w-4 text-rose-400" />
              Report Lost
            </Link>
            <Link
              to="/report?type=FOUND"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              <BadgeCheck className="h-4 w-4" />
              Report Found
            </Link>
            <Link
              to="/items"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Search className="h-4 w-4" />
              Browse All
            </Link>
          </div>
        </section>

        {error ? (
          <ErrorState message={error} onRetry={loadDashboard} />
        ) : (
          <>
            {/* KPI Stat Cards */}
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
              ) : (
                <>
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">Total Lost Items</span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                        <AlertTriangle className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900">
                      {stats?.total_lost_type ?? 0}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {stats?.active_lost ?? 0} currently still lost
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">Total Found Items</span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <BadgeCheck className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900">
                      {stats?.total_found_type ?? 0}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {stats?.active_found ?? 0} awaiting claim · {stats?.returned_count ?? 0} returned
                    </p>
                  </div>

                  <Link
                    to="/my-reports"
                    className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-colors hover:border-indigo-200"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">My Reports</span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <FolderKanban className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900">
                      {myItems.length}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 group-hover:underline">
                      Manage my posts <ArrowRight className="h-3 w-3" />
                    </p>
                  </Link>

                  <Link
                    to="/my-claims"
                    className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-colors hover:border-indigo-200"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-500">My Claims</span>
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                        <ClipboardCheck className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900">
                      {myClaims.length}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {pendingClaimsCount} pending verification
                    </p>
                  </Link>
                </>
              )}
            </section>

            {/* Recent Activity Split */}
            {!loading && (myClaims.length > 0 || myItems.length > 0) && (
              <section className="grid gap-6 lg:grid-cols-2">
                {/* Recent My Claims */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                    <h3 className="text-base font-semibold text-slate-900">My Recent Claims</h3>
                    <Link
                      to="/my-claims"
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      View all
                    </Link>
                  </div>
                  {myClaims.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">
                      You have not submitted any claims yet.
                    </p>
                  ) : (
                    <div className="mt-3 divide-y divide-slate-100">
                      {myClaims.slice(0, 4).map((claim) => (
                        <Link
                          key={claim.id}
                          to={`/items/${claim.item_id}`}
                          className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-slate-50/70 rounded-lg px-2 -mx-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {claim.item_title}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                              <Clock className="h-3 w-3" />
                              {formatDate(claim.created_at)}
                            </p>
                          </div>
                          <ClaimStatusBadge status={claim.status} />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent My Reports */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                    <h3 className="text-base font-semibold text-slate-900">My Recent Reports</h3>
                    <Link
                      to="/my-reports"
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Manage all
                    </Link>
                  </div>
                  {myItems.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">
                      You have not reported any items yet.
                    </p>
                  ) : (
                    <div className="mt-3 divide-y divide-slate-100">
                      {myItems.slice(0, 4).map((item) => (
                        <Link
                          key={item.id}
                          to={`/items/${item.id}`}
                          className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-slate-50/70 rounded-lg px-2 -mx-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {item.location} · {formatDate(item.event_date || item.created_at)}
                            </p>
                          </div>
                          <ItemStatusBadge status={item.status} />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Recently Reported Campus Items */}
            <section>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Recently Reported Across Campus
                  </h3>
                  <p className="text-sm text-slate-500">Latest posts from students and finders</p>
                </div>
                <Link
                  to="/items"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Browse all
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-4">
                {loading ? (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <ItemCardSkeleton key={i} />
                    ))}
                  </div>
                ) : recentItems.length === 0 ? (
                  <EmptyState />
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {recentItems.map((item) => (
                      <ItemCard key={item.id} item={item} />
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </AppLayout>
  );
}

