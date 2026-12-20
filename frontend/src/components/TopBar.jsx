import { IconMenu, IconPlus, IconSearch } from './Icons.jsx'
import { SimulatedBadge } from './StatusBadge.jsx'

const PAGE_META = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Local spare-part network overview for Auto Nagar, Visakhapatnam.',
  },
  inventory: {
    title: 'Inventory',
    subtitle: 'Manage your listed spares and browse nearby simulated stock.',
  },
  search: {
    title: 'Find Spare Parts',
    subtitle: 'Search by part name, part number, or technical specification.',
  },
  map: {
    title: 'Supplier Map',
    subtitle: 'Interactive Auto Nagar, Visakhapatnam map of simulated supplier locations.',
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Live database metrics and clearly labeled illustrative downtime estimates.',
  },
  requests: {
    title: 'Requests',
    subtitle: 'Track incoming and outgoing spare-part requests across the hub.',
  },
}

export default function TopBar({
  activeTab,
  onOpenMobile,
  onOpenAddPart,
  onNavigateSearch,
}) {
  const meta = PAGE_META[activeTab] || PAGE_META.dashboard

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobile}
            className="lg:hidden rounded-md p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation menu"
          >
            <IconMenu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold text-slate-900 truncate">{meta.title}</h1>
              <SimulatedBadge label="Demo Mode — Simulated Data" />
            </div>
            <p className="hidden sm:block text-xs text-slate-500 truncate mt-0.5">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeTab !== 'search' && (
            <button
              type="button"
              onClick={onNavigateSearch}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <IconSearch className="w-3.5 h-3.5" />
              Find Parts
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddPart}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            <IconPlus className="w-3.5 h-3.5" />
            Add Spare Part
          </button>
        </div>
      </div>
    </header>
  )
}