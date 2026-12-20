import {
  IconClose,
  IconDashboard,
  IconFactory,
  IconAnalytics,
  IconInventory,
  IconMapPin,
  IconRequests,
  IconSearch,
} from './Icons.jsx'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: IconDashboard },
  { id: 'inventory', label: 'Inventory', icon: IconInventory },
  { id: 'search', label: 'Find Spare Parts', icon: IconSearch },
  { id: 'map', label: 'Supplier Map', icon: IconMapPin },
  { id: 'requests', label: 'Requests', icon: IconRequests },
  { id: 'analytics', label: 'Analytics', icon: IconAnalytics },
]

export default function Sidebar({
  activeTab,
  onSelectTab,
  incomingPendingCount,
  currentFactory,
  userEmail,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) {
  const content = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-200 w-64">
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-600 text-white font-bold text-sm">
            PB
          </div>
          <div>
            <div className="text-sm font-semibold text-white tracking-tight">PartBridge AI</div>
            <div className="text-[11px] text-slate-400">Auto Nagar Hub, Vizag</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close navigation menu"
        >
          <IconClose className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id)
                onCloseMobile()
              }}
              className={`w-full flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-800 text-white border-l-2 border-sky-400'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border-l-2 border-transparent'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.id === 'requests' && incomingPendingCount > 0 && (
                <span className="rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 text-[11px] font-semibold">
                  {incomingPendingCount}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2.5">
        <div className="rounded-lg bg-slate-800/70 p-3 border border-slate-700/60">
          <div className="flex items-center gap-2 text-xs font-medium text-white">
            <IconFactory className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="truncate">{currentFactory.name}</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 truncate">{currentFactory.location}</p>
          {userEmail && <p className="mt-0.5 text-[10px] text-slate-500 truncate">{userEmail}</p>}
          <span
            className={`mt-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium border ${
              currentFactory.isSimulated
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
            }`}
          >
            {currentFactory.isSimulated ? 'Simulated Demo Profile' : 'Registered (Unverified)'}
          </span>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full rounded-md border border-slate-700 bg-slate-800/50 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{content}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full shadow-xl">{content}</aside>
        </div>
      )}
    </>
  )
}