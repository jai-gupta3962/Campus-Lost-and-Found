const TYPE_STYLES = {
  LOST: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
  FOUND: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
};

const ITEM_STATUS_STYLES = {
  LOST: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
  FOUND: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
  CLAIMED: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20',
  RETURNED: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
};

const CLAIM_STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
  REJECTED: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
};

const REPORT_STATUS_STYLES = {
  OPEN: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
  RESOLVED: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
};

const ROLE_STYLES = {
  ADMIN: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20',
  STUDENT: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-600/15',
};

export function TypeBadge({ type }) {
  const key = String(type || '').toUpperCase();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${
        TYPE_STYLES[key] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {key || 'UNKNOWN'}
    </span>
  );
}

export function ItemStatusBadge({ status }) {
  const key = String(status || '').toUpperCase();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        ITEM_STATUS_STYLES[key] || 'bg-slate-100 text-slate-700'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          key === 'LOST'
            ? 'bg-rose-500'
            : key === 'FOUND'
            ? 'bg-amber-500'
            : key === 'CLAIMED'
            ? 'bg-indigo-500'
            : 'bg-emerald-500'
        }`}
      />
      {key || 'UNKNOWN'}
    </span>
  );
}

export function ClaimStatusBadge({ status }) {
  const key = String(status || '').toUpperCase();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        CLAIM_STATUS_STYLES[key] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {key || 'PENDING'}
    </span>
  );
}

export function ReportStatusBadge({ status }) {
  const key = String(status || '').toUpperCase();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        REPORT_STATUS_STYLES[key] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {key || 'OPEN'}
    </span>
  );
}

export function RoleBadge({ role }) {
  const key = String(role || 'STUDENT').toUpperCase();
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        ROLE_STYLES[key] || ROLE_STYLES.STUDENT
      }`}
    >
      {key}
    </span>
  );
}

