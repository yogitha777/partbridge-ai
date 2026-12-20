import { CURRENT_FACTORY_ID } from '../data/simulatedData.js'
import {
  IconArrowRight,
  IconFactory,
  IconInventory,
  IconMapPin,
  IconPlus,
  IconRequests,
  IconSearch,
  IconWarning,
} from '../components/Icons.jsx'
import { SimulatedBadge } from '../components/StatusBadge.jsx'

export default function DashboardPage({
  inventory,
  factories,
  requests,
  activity,
  onNavigate,
  onOpenAddPart,
}) {
  const totalPartsListed = inventory.length
  const totalUnits = inventory.reduce((sum, item) => sum + item.quantity, 0)
  const externalSuppliers = factories.filter((f) => f.id !== CURRENT_FACTORY_ID)
  const incomingRequests = requests.filter((r) => r.direction === 'incoming')
  const incomingPending = incomingRequests.filter((r) => r.status === 'Pending').length
  const outgoingOpen = requests.filter(
    (r) => r.direction === 'outgoing' && (r.status === 'Pending' || r.status === 'Accepted'),
  ).length

  const kpis = [
    {
      label: 'Total Spare Parts Listed',
      value: totalPartsListed,
      hint: `${totalUnits} total units across hub`,
      icon: IconInventory,
      accent: 'text-sky-700 bg-sky-50 border-sky-100',
    },
    {
      label: 'Available Suppliers',
      value: externalSuppliers.length,
      hint: 'Simulated — Auto Nagar, Vizag',
      icon: IconFactory,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-100',
    },
    {
      label: 'Incoming Requests',
      value: incomingRequests.length,
      hint: `${incomingPending} pending review`,
      icon: IconRequests,
      accent: 'text-amber-700 bg-amber-50 border-amber-100',
    },
    {
      label: 'Active Outgoing Requests',
      value: outgoingOpen,
      hint: 'Pending or Accepted pickups',
      icon: IconSearch,
      accent: 'text-slate-700 bg-slate-100 border-slate-200',
    },
  ]

  const activityStyles = {
    request: 'bg-amber-500',
    accepted: 'bg-sky-600',
    inventory: 'bg-slate-600',
    completed: 'bg-emerald-600',
    rejected: 'bg-rose-500',
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
        <IconWarning className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p>
          <strong>Demonstration Mode:</strong> Factories, stock quantities, and requests shown
          here are <strong>simulated</strong> for Auto Nagar, Visakhapatnam and do not represent
          verified real-world suppliers. Changes are kept in session state until backend APIs are
          connected in later phases.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div
              key={kpi.label}
              className="rounded-lg bg-white border border-slate-200 p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900 tracking-tight">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{kpi.hint}</p>
                </div>
                <div className={`rounded-lg border p-2.5 ${kpi.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </div>
          )
        })}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-lg bg-white border border-slate-200 shadow-xs">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
            <span className="text-xs text-slate-500">Latest {Math.min(activity.length, 6)} events</span>
          </div>
          {activity.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No recent activity yet.</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {activity.slice(0, 6).map((item) => (
                <li key={item.id} className="px-5 py-3.5 flex items-start gap-3">
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                      activityStyles[item.type] || 'bg-slate-400'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-800">{item.message}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{item.timestamp}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-lg bg-white border border-slate-200 shadow-xs p-5">
            <h2 className="text-sm font-semibold text-slate-900">Quick Actions</h2>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('search')}
                className="w-full flex items-center justify-between rounded-md bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <IconSearch className="w-4 h-4" />
                  Search Nearby Spare Parts
                </span>
                <IconArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onOpenAddPart}
                className="w-full flex items-center justify-between rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <IconPlus className="w-4 h-4" />
                  Add Spare Part to Inventory
                </span>
                <IconArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('requests')}
                className="w-full flex items-center justify-between rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <IconRequests className="w-4 h-4" />
                  Review Incoming Requests ({incomingPending})
                </span>
                <IconArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className="w-full flex items-center justify-between rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <IconInventory className="w-4 h-4" />
                  Browse Full Inventory
                </span>
                <IconArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>

          <div className="rounded-lg bg-white border border-slate-200 shadow-xs p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Nearby Suppliers</h2>
              <SimulatedBadge label="Simulated" />
            </div>
            <ul className="mt-3 space-y-2.5">
              {externalSuppliers.slice(0, 4).map((supplier) => (
                <li
                  key={supplier.id}
                  className="flex items-start justify-between gap-2 text-xs border-b border-slate-100 last:border-b-0 pb-2 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-800 truncate">{supplier.name}</div>
                    <div className="text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                      <IconMapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{supplier.type}</span>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-600 shrink-0">
                    {supplier.distanceKm} km
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  )
}