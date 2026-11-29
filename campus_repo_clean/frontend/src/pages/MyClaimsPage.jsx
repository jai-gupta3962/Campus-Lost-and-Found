import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, MapPin, Calendar, ExternalLink } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import { TableSkeleton } from '../components/ui/Skeletons';
import { ClaimStatusBadge, ItemStatusBadge, TypeBadge } from '../components/ui/StatusBadge';
import { claimsApi } from '../api/client';
import { formatDate } from '../constants/campus';

const STATUS_TABS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];

export default function MyClaimsPage() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusTab, setStatusTab] = useState('ALL');

  const loadClaims = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await claimsApi.mine();
      setClaims(res.data || []);
    } catch (err) {
      setError(err.userMessage || 'Unable to load your claims.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  const filtered =
    statusTab === 'ALL' ? claims : claims.filter((c) => c.status === statusTab);

  return (
    <AppLayout title="My Claims">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">My Ownership Claims</h1>
            <p className="mt-1 text-sm text-slate-500">
              Track verification status for items you have claimed on campus.
            </p>
          </div>
          <Link
            to="/items"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Browse Found Items
          </Link>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const count =
              tab === 'ALL' ? claims.length : claims.filter((c) => c.status === tab).length;
            const active = statusTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] ${
                    active ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <TableSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadClaims} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title={statusTab === 'ALL' ? 'No claims submitted yet' : `No ${statusTab.toLowerCase()} claims`}
            description="When you find an item belonging to you, submit a verification claim from its details page."
            action={
              <Link
                to="/items"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Browse Campus Items
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4">
            {filtered.map((claim) => (
              <div
                key={claim.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ClaimStatusBadge status={claim.status} />
                    <TypeBadge type={claim.item_type} />
                    <ItemStatusBadge status={claim.item_status} />
                    <span className="text-xs text-slate-400">· {claim.item_category}</span>
                  </div>

                  <Link
                    to={`/items/${claim.item_id}`}
                    className="inline-flex items-center gap-1.5 text-base font-semibold text-slate-900 hover:text-indigo-600"
                  >
                    <span>{claim.item_title}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                  </Link>

                  <p className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                    <span className="font-medium text-slate-500">Your verification note: </span>
                    {claim.message}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    {claim.item_location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {claim.item_location}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      Claimed on {formatDate(claim.created_at)}
                    </span>
                    {claim.item_owner_name && <span>Posted by {claim.item_owner_name}</span>}
                  </div>
                </div>

                <div className="shrink-0">
                  <Link
                    to={`/items/${claim.item_id}`}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    View Item
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

