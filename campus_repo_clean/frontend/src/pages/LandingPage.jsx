import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  FilePlus2,
  BadgeCheck,
  Lock,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import ItemCard from '../components/ui/ItemCard';
import { ItemCardSkeleton } from '../components/ui/Skeletons';
import EmptyState from '../components/ui/EmptyState';
import { itemsApi } from '../api/client';

export default function LandingPage() {
  const [query, setQuery] = useState('');
  const [recentItems, setRecentItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [itemsRes, statsRes] = await Promise.allSettled([
          itemsApi.search({ limit: 6, sort: 'newest' }),
          itemsApi.stats(),
        ]);
        if (!active) return;
        if (itemsRes.status === 'fulfilled') {
          setRecentItems(itemsRes.value.data || []);
        } else {
          setError(itemsRes.reason?.userMessage || 'Unable to fetch recent campus items.');
        }
        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value.data || null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/items?q=${encodeURIComponent(q)}` : '/items');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-slate-50/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Official Campus Recovery &amp; Verification Portal
            </div>

            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Lost something?{' '}
              <span className="text-indigo-600">Find it on campus.</span>
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              Report misplaced ID cards, electronics, bags, and textbooks in seconds. Search verified
              campus listings, submit proof-of-ownership claims, and track returns end-to-end.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by item, brand, or campus location (e.g., Library, AirPods)..."
                  className="w-full rounded-xl bg-transparent py-2.5 pl-11 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                Search Items
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Primary CTAs */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/report?type=LOST"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-slate-800"
              >
                <FilePlus2 className="h-4 w-4 text-rose-400" />
                Report Lost Item
              </Link>
              <Link
                to="/report?type=FOUND"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50"
              >
                <BadgeCheck className="h-4 w-4 text-emerald-600" />
                Report Found Item
              </Link>
            </div>

            {/* Live Metrics Strip */}
            <div className="mx-auto mt-12 grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-xs">
                <p className="text-2xl font-bold tabular-nums text-slate-900">
                  {stats ? stats.total_items : '—'}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Total Reports</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-xs">
                <p className="text-2xl font-bold tabular-nums text-rose-600">
                  {stats ? stats.active_lost : '—'}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Active Lost</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-xs">
                <p className="text-2xl font-bold tabular-nums text-amber-600">
                  {stats ? stats.active_found : '—'}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Found &amp; Waiting</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-xs">
                <p className="text-2xl font-bold tabular-nums text-emerald-600">
                  {stats ? stats.returned_count : '—'}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Safely Returned</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recently Reported Items */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Live Campus Feed
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Recently Reported Items
            </h2>
          </div>
          <Link
            to="/items"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Browse all items
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ItemCardSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-sm text-amber-900">
              <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Live feed unavailable</p>
                <p className="mt-0.5 text-amber-800">{error}</p>
              </div>
            </div>
          ) : recentItems.length === 0 ? (
            <EmptyState
              title="No items reported yet"
              description="Be the first to report a lost or found item on campus."
              action={
                <Link
                  to="/report"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Report an Item
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recentItems.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-slate-200/80 bg-slate-50/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Simple Workflow
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How CampusFind Works
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              A structured lifecycle from initial report to verified campus handover.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-600">
                01
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">Post a Lost or Found Report</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Submit item details, category, campus building or room, date, and an optional photo so
                others can spot it quickly.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-600">
                02
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">Search &amp; Submit a Claim</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Filter across categories and campus locations, then file a claim with unique identifying
                proof to verify ownership.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-600">
                03
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">Verify &amp; Mark Returned</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Finders or campus administrators approve verified claims, updating item status from Found
                to Claimed and Returned.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Safety */}
      <section id="trust-safety" className="border-t border-slate-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Trust &amp; Safety
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Built for verified campus accountability
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Unlike scattered chat groups or bulletin boards, every item and claim in CampusFind is
                tracked with strict role-based access control and moderation oversight.
              </p>

              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Lock className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Private Proof Verification</h4>
                    <p className="mt-0.5 text-sm text-slate-600">
                      Ownership clues submitted in claims are only visible to the item reporter and campus
                      administrators.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Proctor Moderation Queue</h4>
                    <p className="mt-0.5 text-sm text-slate-600">
                      Students can flag duplicate or suspicious listings for immediate review in the Admin
                      moderation dashboard.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Enforced Status Lifecycle</h4>
                    <p className="mt-0.5 text-sm text-slate-600">
                      Validated forward transitions (Lost → Found → Claimed → Returned) ensure transparent
                      auditability.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Item Lifecycle Flow
                  </span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                    Verified
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {[
                    { label: 'LOST', desc: 'Owner posts item with location & date', dot: 'bg-rose-500' },
                    { label: 'FOUND', desc: 'Finder turns in or logs found item', dot: 'bg-amber-500' },
                    { label: 'CLAIMED', desc: 'Ownership claim reviewed & approved', dot: 'bg-indigo-500' },
                    { label: 'RETURNED', desc: 'Handed back to owner securely', dot: 'bg-emerald-500' },
                  ].map((step) => (
                    <div
                      key={step.label}
                      className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                    >
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${step.dot}`} />
                      <div className="flex-1">
                        <span className="text-xs font-bold tracking-wide text-slate-900">
                          {step.label}
                        </span>
                        <p className="text-xs text-slate-500">{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

