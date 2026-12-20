import { useMemo, useState } from 'react'
import {
  CURRENT_FACTORY_ID,
  PART_CATEGORIES,
  PART_CONDITIONS,
  getFactoryById,
} from '../data/simulatedData.js'
import { IconPlus, IconSearch } from '../components/Icons.jsx'
import { ConditionBadge, SimulatedBadge } from '../components/StatusBadge.jsx'

export default function InventoryPage({
  inventory,
  onOpenAddPart,
  onRequestPart,
}) {
  const [searchText, setSearchText] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [conditionFilter, setConditionFilter] = useState('All')
  const [scopeFilter, setScopeFilter] = useState('all')

  const filteredParts = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    return inventory.filter((part) => {
      if (categoryFilter !== 'All' && part.category !== categoryFilter) return false
      if (conditionFilter !== 'All' && part.condition !== conditionFilter) return false
      if (scopeFilter === 'mine' && part.factoryId !== CURRENT_FACTORY_ID) return false
      if (scopeFilter === 'nearby' && part.factoryId === CURRENT_FACTORY_ID) return false

      if (!q) return true
      const factory = getFactoryById(part.factoryId)
      const haystack = `${part.name} ${part.partNumber} ${part.category} ${part.specs} ${factory.name}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [inventory, searchText, categoryFilter, conditionFilter, scopeFilter])

  function clearFilters() {
    setSearchText('')
    setCategoryFilter('All')
    setConditionFilter('All')
    setScopeFilter('all')
  }

  const hasActiveFilters =
    searchText.trim() !== '' ||
    categoryFilter !== 'All' ||
    conditionFilter !== 'All' ||
    scopeFilter !== 'all'

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-white border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <IconSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Filter by part name, part number, specs, or factory..."
              aria-label="Filter inventory"
              className="w-full rounded-md border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
          >
            <option value="All">All Categories</option>
            {PART_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={conditionFilter}
            onChange={(e) => setConditionFilter(e.target.value)}
            aria-label="Filter by condition"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
          >
            <option value="All">All Conditions</option>
            {PART_CONDITIONS.map((cond) => (
              <option key={cond} value={cond}>
                {cond}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenAddPart}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <IconPlus className="w-4 h-4" />
            Add Spare Part
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="inline-flex rounded-md border border-slate-200 p-0.5 bg-slate-50">
            {[
              { id: 'all', label: 'All Stock' },
              { id: 'mine', label: 'My Factory' },
              { id: 'nearby', label: 'Nearby Suppliers' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScopeFilter(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  scopeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-800">{filteredParts.length}</strong> of{' '}
              {inventory.length} parts
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sky-700 hover:underline font-medium cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      {filteredParts.length === 0 ? (
        <div className="rounded-lg bg-white border border-slate-200 p-10 text-center">
          <p className="text-sm font-medium text-slate-800">No spare parts match your filters.</p>
          <p className="text-xs text-slate-500 mt-1">
            Try clearing search filters or add a new spare part to your inventory.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="rounded-lg bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Part Name & Specs</th>
                  <th className="py-3 px-4">Part Number</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Qty</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-4">Factory (Simulated)</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredParts.map((part) => {
                  const factory = getFactoryById(part.factoryId)
                  const isMine = part.factoryId === CURRENT_FACTORY_ID
                  return (
                    <tr key={part.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-medium text-slate-900">{part.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5 truncate" title={part.specs}>
                          {part.specs}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {part.partNumber}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {part.category}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-900 tabular-nums">
                        {part.quantity}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <ConditionBadge condition={part.condition} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-medium text-slate-800">{factory.name}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[11px] text-slate-500">
                            {isMine ? 'Internal Stock' : `${factory.distanceKm} km away`}
                          </span>
                          <SimulatedBadge label="Simulated" />
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {isMine ? (
                          <span className="text-xs text-slate-400">Own stock</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRequestPart({ part, factory, matchType: 'exact' })}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
                          >
                            Request
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {filteredParts.map((part) => {
              const factory = getFactoryById(part.factoryId)
              const isMine = part.factoryId === CURRENT_FACTORY_ID
              return (
                <div key={part.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{part.name}</div>
                      <div className="text-xs font-mono text-slate-600">{part.partNumber}</div>
                    </div>
                    <ConditionBadge condition={part.condition} />
                  </div>
                  <p className="text-xs text-slate-500">{part.specs}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                    <span className="text-slate-700">
                      {part.category} · <strong>Qty {part.quantity}</strong>
                    </span>
                    <SimulatedBadge label="Simulated" />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-xs text-slate-600">{factory.name}</span>
                    {!isMine && (
                      <button
                        type="button"
                        onClick={() => onRequestPart({ part, factory, matchType: 'exact' })}
                        className="rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        Request
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}