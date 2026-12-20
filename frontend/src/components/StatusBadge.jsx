export function SimulatedBadge({ label = 'Simulated Data' }) {
  return (
    <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
      {label}
    </span>
  )
}

export function RequestStatusBadge({ status }) {
  const styles = {
    Pending: 'bg-amber-50 text-amber-800 border-amber-200',
    Accepted: 'bg-sky-50 text-sky-800 border-sky-200',
    Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
    Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  )
}

export function ConditionBadge({ condition }) {
  const styles = {
    New: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Surplus: 'bg-slate-100 text-slate-700 border-slate-200',
    Refurbished: 'bg-sky-50 text-sky-700 border-sky-200',
  }
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium border ${
        styles[condition] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {condition}
    </span>
  )
}

export function MatchTypeBadge({ matchType }) {
  if (matchType === 'exact') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
        Exact Match
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
      Potential Match
    </span>
  )
}

export function UrgencyBadge({ urgency }) {
  const styles = {
    'Line Down': 'bg-rose-50 text-rose-700 border-rose-200',
    Urgent: 'bg-amber-50 text-amber-800 border-amber-200',
    Standard: 'bg-slate-50 text-slate-600 border-slate-200',
  }
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium border ${
        styles[urgency] || styles.Standard
      }`}
    >
      {urgency}
    </span>
  )
}