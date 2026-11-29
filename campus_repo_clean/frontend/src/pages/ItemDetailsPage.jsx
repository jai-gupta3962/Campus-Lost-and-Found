import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Tag,
  User as UserIcon,
  ShieldAlert,
  HandHeart,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  Package,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import AppLayout from '../components/layout/AppLayout';
import ItemCard from '../components/ui/ItemCard';
import ConfirmModal from '../components/ui/ConfirmModal';
import ErrorState from '../components/ui/ErrorState';
import { ClaimStatusBadge, ItemStatusBadge, TypeBadge } from '../components/ui/StatusBadge';
import { itemsApi, claimsApi, reportsApi, resolveImageUrl } from '../api/client';
import { ALLOWED_STATUS_TRANSITIONS, ITEM_STATUS_FLOW, formatDate } from '../constants/campus';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ItemDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const toast = useToast();

  const [item, setItem] = useState(null);
  const [relatedItems, setRelatedItems] = useState([]);
  const [itemClaims, setItemClaims] = useState([]);
  const [myClaim, setMyClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [claimMessage, setClaimMessage] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [reviewingClaimId, setReviewingClaimId] = useState(null);

  const loadItemData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await itemsApi.getById(id);
      const foundItem = res.data;
      setItem(foundItem);

      // Load related items by category
      const relatedPromise = itemsApi
        .search({ category: foundItem.category, limit: 4 })
        .then((r) => (r.data || []).filter((it) => String(it.id) !== String(foundItem.id)).slice(0, 3))
        .catch(() => []);

      const isOwnerOrAdmin = isAuthenticated && (user?.role === 'ADMIN' || user?.id === foundItem.user_id);

      const claimsPromise = isOwnerOrAdmin
        ? claimsApi
            .forItem(foundItem.id)
            .then((r) => r.data || [])
            .catch(() => [])
        : Promise.resolve([]);

      const myClaimsPromise =
        isAuthenticated && !isOwnerOrAdmin
          ? claimsApi
              .mine()
              .then((r) => (r.data || []).find((c) => String(c.item_id) === String(foundItem.id)) || null)
              .catch(() => null)
          : Promise.resolve(null);

      const [related, claimsForThisItem, userClaim] = await Promise.all([
        relatedPromise,
        claimsPromise,
        myClaimsPromise,
      ]);

      setRelatedItems(related);
      setItemClaims(claimsForThisItem);
      setMyClaim(userClaim);
    } catch (err) {
      setError(err.userMessage || 'Unable to load item details.');
    } finally {
      setLoading(false);
    }
  }, [id, isAuthenticated, user]);

  useEffect(() => {
    loadItemData();
  }, [loadItemData]);

  const isOwner = Boolean(user && item && user.id === item.user_id);
  const canManage = isOwner || isAdmin;
  const nextStatuses = item ? ALLOWED_STATUS_TRANSITIONS[item.status] || [] : [];

  const handleStatusChange = async (targetStatus) => {
    setUpdatingStatus(true);
    try {
      const res = await itemsApi.updateStatus(item.id, targetStatus);
      setItem((prev) => ({ ...prev, status: res.data.status }));
      toast.success(`Item status updated to ${targetStatus}.`);
    } catch (err) {
      toast.error(err.userMessage || 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await itemsApi.remove(item.id);
      toast.success('Item deleted successfully.');
      navigate('/my-reports', { replace: true });
    } catch (err) {
      toast.error(err.userMessage || 'Failed to delete item.');
      setDeleting(false);
    }
  };

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    if (claimMessage.trim().length < 5) {
      toast.error('Please enter at least 5 characters of verification proof.');
      return;
    }
    setSubmittingClaim(true);
    try {
      const res = await claimsApi.submit(item.id, claimMessage.trim());
      setMyClaim(res.data);
      setClaimMessage('');
      toast.success('Claim submitted! Awaiting owner or admin review.');
    } catch (err) {
      toast.error(err.userMessage || 'Failed to submit claim.');
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleReviewClaim = async (claimId, decision) => {
    setReviewingClaimId(claimId);
    try {
      await claimsApi.review(claimId, decision);
      toast.success(`Claim ${decision.toLowerCase()} successfully.`);
      await loadItemData();
    } catch (err) {
      toast.error(err.userMessage || 'Unable to review claim.');
    } finally {
      setReviewingClaimId(null);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (reportReason.trim().length < 5) {
      toast.error('Please describe why you are flagging this post (min 5 characters).');
      return;
    }
    setSubmittingReport(true);
    try {
      await reportsApi.create(item.id, reportReason.trim());
      toast.success('Report submitted to Campus Proctor moderation.');
      setReportOpen(false);
      setReportReason('');
    } catch (err) {
      toast.error(err.userMessage || 'Failed to file report.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const imgSrc = resolveImageUrl(item?.image_url);

  const body = (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/items"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse Items
        </Link>

        {isAuthenticated && !isOwner && item && (
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Report / Flag Post
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-8 lg:grid-cols-3 animate-pulse">
          <div className="lg:col-span-2 space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="h-72 w-full rounded-xl bg-slate-100" />
            <div className="h-7 w-1/2 rounded bg-slate-200" />
            <div className="h-4 w-full rounded bg-slate-100" />
            <div className="h-4 w-5/6 rounded bg-slate-100" />
          </div>
          <div className="h-64 rounded-2xl border border-slate-200 bg-white p-6" />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadItemData} />
      ) : item ? (
        <>
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Left Main Details */}
            <div className="lg:col-span-2 space-y-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
                {imgSrc ? (
                  <div className="h-72 w-full bg-slate-100 sm:h-96">
                    <img src={imgSrc} alt={item.title} className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <div className="flex h-56 w-full flex-col items-center justify-center gap-2 border-b border-slate-100 bg-slate-50 text-slate-400">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-indigo-600 shadow-xs">
                      <Package className="h-7 w-7" />
                    </div>
                    <span className="text-xs font-medium text-slate-500">
                      No photo attached · {item.category}
                    </span>
                  </div>
                )}

                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <TypeBadge type={item.type} />
                      <ItemStatusBadge status={item.status} />
                    </div>
                    <span className="text-xs text-slate-500">
                      Posted {formatDate(item.created_at)}
                    </span>
                  </div>

                  <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                    {item.title}
                  </h1>

                  <div className="mt-5 grid gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-4 sm:grid-cols-3">
                    <div className="flex items-center gap-2.5">
                      <Tag className="h-4 w-4 shrink-0 text-indigo-600" />
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                          Category
                        </p>
                        <p className="text-sm font-semibold text-slate-800">{item.category}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <MapPin className="h-4 w-4 shrink-0 text-indigo-600" />
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                          Location
                        </p>
                        <p className="text-sm font-semibold text-slate-800">{item.location}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Calendar className="h-4 w-4 shrink-0 text-indigo-600" />
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                          Date Reported
                        </p>
                        <p className="text-sm font-semibold text-slate-800">
                          {formatDate(item.event_date || item.created_at)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                      Description
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
                      {item.description}
                    </p>
                  </div>

                  {/* Status Lifecycle Stepper */}
                  <div className="mt-8 border-t border-slate-100 pt-6">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Item Lifecycle Progress
                    </h2>
                    <div className="mt-3 grid grid-cols-4 gap-2">
                      {ITEM_STATUS_FLOW.map((step, idx) => {
                        const currentIdx = ITEM_STATUS_FLOW.indexOf(item.status);
                        const reached = idx <= currentIdx;
                        const isCurrent = idx === currentIdx;
                        return (
                          <div
                            key={step}
                            className={`rounded-xl border px-3 py-2 text-center text-xs font-semibold transition-colors ${
                              isCurrent
                                ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                                : reached
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700'
                                : 'border-slate-200 bg-slate-50 text-slate-400'
                            }`}
                          >
                            {step}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Claims Review Panel for Owner / Admin */}
              {canManage && (
                <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        Submitted Ownership Claims ({itemClaims.length})
                      </h2>
                      <p className="text-xs text-slate-500">
                        Verify claimant details before approving handover.
                      </p>
                    </div>
                  </div>

                  {itemClaims.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">
                      No claims have been submitted for this item yet.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {itemClaims.map((claim) => (
                        <div
                          key={claim.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {claim.claimant_name}
                              </p>
                              <p className="text-xs text-slate-500">
                                {claim.claimant_email} · {formatDate(claim.created_at)}
                              </p>
                            </div>
                            <ClaimStatusBadge status={claim.status} />
                          </div>

                          <p className="mt-3 rounded-lg border border-slate-200/70 bg-white p-3 text-sm text-slate-700">
                            {claim.message}
                          </p>

                          {claim.status === 'PENDING' && (
                            <div className="mt-3 flex flex-wrap justify-end gap-2">
                              <button
                                type="button"
                                disabled={reviewingClaimId === claim.id}
                                onClick={() => handleReviewClaim(claim.id, 'REJECTED')}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </button>
                              <button
                                type="button"
                                disabled={reviewingClaimId === claim.id}
                                onClick={() => handleReviewClaim(claim.id, 'APPROVED')}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve &amp; Mark Claimed
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Sidebar Actions */}
            <div className="space-y-6">
              {/* Reporter Card */}
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Reported By
                </h2>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.reported_by}
                    </p>
                    <p className="truncate text-xs text-slate-500">{item.reporter_email}</p>
                  </div>
                </div>
              </div>

              {/* Owner / Admin Management Card */}
              {canManage ? (
                <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
                  <h2 className="text-base font-semibold text-slate-900">Manage Listing</h2>

                  {nextStatuses.length > 0 ? (
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        Advance Item Status
                      </p>
                      <div className="mt-2 flex flex-col gap-2">
                        {nextStatuses.map((nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            disabled={updatingStatus}
                            onClick={() => handleStatusChange(nextStatus)}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
                          >
                            Mark as {nextStatus}
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                      This item has completed its lifecycle ({item.status}).
                    </div>
                  )}

                  <div className="flex gap-2 border-t border-slate-100 pt-4">
                    <Link
                      to={`/items/${item.id}/edit`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-4 w-4" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteModalOpen(true)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                /* Claim Box for Other Users */
                <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
                  <div className="flex items-center gap-2">
                    <HandHeart className="h-5 w-5 text-indigo-600" />
                    <h2 className="text-base font-semibold text-slate-900">
                      {item.type === 'FOUND' ? 'Claim This Item' : 'Found This Item?'}
                    </h2>
                  </div>

                  {!isAuthenticated ? (
                    <div className="mt-3 space-y-3">
                      <p className="text-sm text-slate-600">
                        Sign in with your student account to submit an ownership claim or contact the
                        reporter.
                      </p>
                      <Link
                        to="/login"
                        state={{ from: { pathname: `/items/${item.id}` } }}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                      >
                        Sign in to Claim
                      </Link>
                    </div>
                  ) : ['CLAIMED', 'RETURNED'].includes(item.status) ? (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-600">
                      This item is already marked as{' '}
                      <span className="font-semibold text-slate-900">{item.status}</span> and is no
                      longer accepting new claims.
                    </div>
                  ) : myClaim ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
                          <Clock className="h-3.5 w-3.5" />
                          Your Claim Status
                        </span>
                        <ClaimStatusBadge status={myClaim.status} />
                      </div>
                      <p className="text-xs text-slate-700">{myClaim.message}</p>
                      <Link
                        to="/my-claims"
                        className="inline-block text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        View in My Claims →
                      </Link>
                    </div>
                  ) : (
                    <form onSubmit={handleClaimSubmit} className="mt-3 space-y-3">
                      <p className="text-xs leading-relaxed text-slate-500">
                        Provide specific identifying details (serial number, stickers, contents, or
                        where you lost it) to verify ownership.
                      </p>
                      <textarea
                        rows={4}
                        value={claimMessage}
                        onChange={(e) => setClaimMessage(e.target.value)}
                        placeholder="Describe unique marks, contents, or proof of ownership..."
                        className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                        required
                      />
                      <button
                        type="submit"
                        disabled={submittingClaim}
                        className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
                      >
                        {submittingClaim ? 'Submitting Claim...' : 'Submit Ownership Claim'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Related Items */}
          {relatedItems.length > 0 && (
            <section className="border-t border-slate-200 pt-8">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Related Items in {item.category}
              </h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {relatedItems.map((rel) => (
                  <ItemCard key={rel.id} item={rel} />
                ))}
              </div>
            </section>
          )}
        </>
      ) : null}

      {/* Report Post Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">Flag or Report Post</h3>
            <p className="mt-1 text-sm text-slate-500">
              Let Campus Proctors know if this post is duplicate, spam, or contains inaccurate details.
            </p>
            <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
              <textarea
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Reason for reporting this listing..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
                required
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {submittingReport ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteModalOpen}
        title="Delete this item post?"
        description="This will permanently remove the item listing and any associated claims. This action cannot be undone."
        confirmLabel="Delete Post"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModalOpen(false)}
      />
    </div>
  );

  if (isAuthenticated) {
    return <AppLayout title="Item Details">{body}</AppLayout>;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{body}</main>
      <Footer />
    </div>
  );
}

