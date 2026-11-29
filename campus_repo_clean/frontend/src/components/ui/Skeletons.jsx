export function ItemCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs animate-pulse">
      <div className="h-44 w-full rounded-xl bg-slate-100" />
      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="h-5 w-16 rounded-full bg-slate-100" />
        <div className="h-5 w-20 rounded-full bg-slate-100" />
      </div>
      <div className="mt-3 h-5 w-3/4 rounded-md bg-slate-200/80" />
      <div className="mt-2 h-4 w-full rounded-md bg-slate-100" />
      <div className="mt-1.5 h-4 w-2/3 rounded-md bg-slate-100" />
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="h-4 w-28 rounded-md bg-slate-100" />
        <div className="h-4 w-20 rounded-md bg-slate-100" />
      </div>
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 w-24 rounded bg-slate-100" />
        <div className="h-9 w-9 rounded-xl bg-slate-100" />
      </div>
      <div className="mt-4 h-8 w-16 rounded bg-slate-200/80" />
      <div className="mt-2 h-3.5 w-32 rounded bg-slate-100" />
    </div>
  );
}

export function TableSkeleton({ rows = 4 }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-3.5">
        <div className="h-4 w-48 rounded bg-slate-200/70 animate-pulse" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 px-6 py-4 animate-pulse">
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/3 rounded bg-slate-200/80" />
              <div className="h-3.5 w-1/2 rounded bg-slate-100" />
            </div>
            <div className="h-6 w-20 rounded-full bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

