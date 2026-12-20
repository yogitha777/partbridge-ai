import { useCallback, useEffect, useState } from 'react'
import { analyticsApi } from '../services/apiClient.js'
import { IconWarning } from '../components/Icons.jsx'
import { SimulatedBadge } from '../components/StatusBadge.jsx'

const STATUS_COLORS = {
  Pending: 'bg-amber-500',
  Accepted: 'bg-sky-600',
  Rejected: 'bg-rose-500',
  Completed: 'bg-emerald-600',
}

export default function AnalyticsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAnalytics = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const summary = await analyticsApi.summary()
      setData(summary)
    } catch (err) {
      setError(err.message || 'Unable to load analytics summary.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAnalytics()
  }, [loadAnalytics])

  if (loading) {
    return (
      <div className="rounded-lg bg-white border border-slate-200 p-12 text-center">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
        <p className="mt-3 text-xs text-slate-500">Computing live analytics from SQLite...</p>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center justify-between gap-3">
        <span>{error || 'No analytics data available.'}</span>
        <button
          type="button"
          onClick={loadAnalytics}
          className="rounded border border-rose-300 bg-white px-2.5 py-1 font-medium hover:bg-rose-100 cursor-pointer"
        >
          Retry
        </button>
      </div>
    )
  }

  const maxStatusCount = Math.max(1, ...Object.values(data.requests_by_status || {}))
  const maxCategoryCount = Math.max(1, ...(data.inventory_by_category || []).map((c) => c.parts_count))
  const est = data.estimated_savings

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
        <IconWarning className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p>
          <strong>Data Transparency:</strong> Counts of parts, categories, and requests are read
          directly from the SQLite database (using simulated Auto Nagar seed records where marked).
          Estimated downtime reduction and cost savings below are strictly{' '}
          <strong>illustrative estimates</strong> — not verified actual factory savings.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-lg bg-white border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Total Spare Parts Listed</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{data.total_parts_listed}</p>
          <p className="mt-1 text-xs text-slate-500">
            {data.total_units_available} total units · {data.external_suppliers_count} nearby suppliers
          </p>
        </div>

        <div className="rounded-lg bg-white border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Incoming / Outgoing Requests</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {data.incoming_requests} <span className="text-slate-400 font-normal">/</span>{' '}
            {data.outgoing_requests}
          </p>
          <p className="mt-1 text-xs text-slate-500">{data.total_requests} total for your factory</p>
        </div>

        <div className="rounded-lg bg-white border border-slate-200 p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Accepted &amp; Completed</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {data.accepted_or_completed_requests}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {data.requests_by_status.Accepted} accepted · {data.requests_by_status.Completed} completed
          </p>
        </div>

        <div className="rounded-lg bg-white border border-amber-200 p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">Est. Downtime Savings</p>
            <SimulatedBadge label="Illustrative" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            INR {est.estimated_cost_savings_inr.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            ~{est.estimated_downtime_hours_saved} hrs saved (illustrative formula)
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg bg-white border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Requests by Status</h2>
            <span className="text-xs text-slate-500">SQLite live count</span>
          </div>
          <div className="space-y-3">
            {Object.entries(data.requests_by_status).map(([status, count]) => {
              const pct = Math.round((count / maxStatusCount) * 100)
              return (
                <div key={status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{status}</span>
                    <span className="font-mono font-semibold text-slate-900">{count}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${STATUS_COLORS[status] || 'bg-slate-500'}`}
                      style={{ width: `${count === 0 ? 0 : Math.max(pct, 6)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-lg bg-white border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Inventory by Category</h2>
            <span className="text-xs text-slate-500">{data.total_parts_listed} listings</span>
          </div>
          <div className="space-y-3">
            {data.inventory_by_category.map((cat) => {
              const pct = Math.round((cat.parts_count / maxCategoryCount) * 100)
              return (
                <div key={cat.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{cat.category}</span>
                    <span className="text-slate-600">
                      <strong className="text-slate-900">{cat.parts_count}</strong> {cat.parts_count === 1 ? 'part' : 'parts'} ·{' '}
                      {cat.units} {cat.units === 1 ? 'unit' : 'units'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-sky-700"
                      style={{ width: `${Math.max(pct, 6)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="rounded-lg bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Supplier Stock &amp; Request Activity
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-500">Excludes your factory&apos;s own inventory</span>
            <SimulatedBadge label={`${data.simulated_suppliers_count} Simulated Suppliers`} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4 text-right">Parts Listed</th>
                <th className="py-3 px-4 text-right">Total Units</th>
                <th className="py-3 px-4 text-right">Requests w/ You</th>
                <th className="py-3 px-4">Provenance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {data.supplier_activity.map((row) => (
                <tr key={row.factory_id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-medium text-slate-900">{row.name}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{row.factory_type}</td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-800">
                    {row.available_parts_count}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-800">
                    {row.total_units}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900">
                    {row.request_count}
                  </td>
                  <td className="py-3 px-4">
                    <SimulatedBadge
                      label={row.is_simulated ? 'Simulated' : 'Unverified Real'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg bg-white border border-amber-200 p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Estimated Savings Assumptions
            </h3>
            <SimulatedBadge label="Illustrative Only" />
          </div>
          <p className="text-xs text-slate-600">{est.disclaimer}</p>
          <ul className="text-xs text-slate-700 space-y-1 pt-1 list-disc list-inside">
            <li>
              Completed requests counted: <strong>{est.completed_requests_counted}</strong>
            </li>
            <li>
              Assumed time saved vs. outstation sourcing:{' '}
              <strong>{est.assumed_hours_saved_per_request} hrs/request</strong>
            </li>
            <li>
              Assumed line downtime cost:{' '}
              <strong>INR {est.assumed_downtime_cost_inr_per_hour.toLocaleString('en-IN')}/hr</strong>
            </li>
            <li>
              Formula: {est.completed_requests_counted} × {est.assumed_hours_saved_per_request} hrs
              × INR {est.assumed_downtime_cost_inr_per_hour.toLocaleString('en-IN')} ={' '}
              <strong>INR {est.estimated_cost_savings_inr.toLocaleString('en-IN')}</strong>
            </li>
          </ul>
        </div>

        <div className="rounded-lg bg-white border border-slate-200 p-5 shadow-xs space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Exact vs. Potential Match Metrics
          </h3>
          <p className="text-xs text-slate-600">{data.match_telemetry_note}</p>
          <p className="text-xs text-slate-500 pt-1">
            To run live Exact vs. Potential technical-specification comparisons against SQLite
            inventory, open the <strong>Find Spare Parts</strong> tab.
          </p>
        </div>
      </section>
    </div>
  )
}