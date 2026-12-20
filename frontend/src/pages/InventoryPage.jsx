import { useMemo, useState } from 'react'
import { PART_CATEGORIES, PART_CONDITIONS } from '../data/simulatedData.js'
import { IconPlus, IconSearch } from '../components/Icons.jsx'
import { ConditionBadge, SimulatedBadge } from '../components/StatusBadge.jsx'

export default function InventoryPage({
  currentFactoryId,
  factories,
  inventory,
  supplierFilterId,
  onClearSupplierFilter,
  onOpenAddPart,
  onDeletePart,
  onRequestPart,
}) {
  const [searchText, setSearchText] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [conditionFilter, setConditionFilter] = useState('All')
  const [scopeFilter, setScopeFilter] = useState('all')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const factoryMap = useMemo(() => new Map(factories.map((f) => [f.id, f])), [factories])
  const selectedSupplier = supplierFilterId ? factoryMap.get(supplierFilterId) : null

  const filteredParts = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    return inventory.filter((part) => {
      if (supplierFilterId && part.factoryId !== supplierFilterId) return false
      if (categoryFilter !== 'All' && part.category !== categoryFilter) return false
      if (conditionFilter !== 'All' && part.condition !== conditionFilter) return false
      if (!supplierFilterId) {
        if (scopeFilter === 'mine' && part.factoryId !== currentFactoryId) return false
        if (scopeFilter === 'nearby' && part.factoryId === currentFactoryId) return false
      }
      if (!q) return true
      const factory = factoryMap.get(part.factoryId)
      const haystack = `${part.name} ${part.partNumber} ${part.category} ${part.specs} ${factory?.name || part.factoryName || ''}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [inventory, factoryMap, currentFactoryId, supplierFilterId, searchText, categoryFilter, conditionFilter, scopeFilter])

  function clearFilters() {
    setSearchText('')
    setCategoryFilter('All')
    setConditionFilter('All')
    setScopeFilter('all')
    if (onClearSupplierFilter) onClearSupplierFilter()
  }

  function renderActionCell(part, factory, isMine, compact = false) {
    if (!isMine) {
      return (
        <button
          type="button"
          onClick={() => onRequestPart({ part, factory, matchType: 'exact' })}
          className={`rounded-md border border-slate-300 bg-white ${compact ? 'px-3 py-1.5' : 'px-2.5 py-1'} text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer`}
        >
          Request
        </button>
      )
    }

    if (confirmDeleteId === part.id) {
      return (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setConfirmDeleteId(null)
              onDeletePart(part)
            }}
            className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
          >
            Confirm Delete
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteId(null)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )
    }

    return (
      <button
        type="button"
        onClick={() => setConfirmDeleteId(part.id)}
        className={`rounded-md border border-rose-200 bg-rose-50 ${compact ? 'px-3 py-1.5' : 'px-2.5 py-1'} text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer`}
      >
        Delete
      </button>
    )
  }

  const hasActiveFilters = Boolean(supplierFilterId) || searchText.trim() !== '' || categoryFilter !== 'All' || conditionFilter !== 'All' || scopeFilter !== 'all'

  return (
    <div className="space-y-4">
      {selectedSupplier && (
        <div className="rounded-lg bg-sky-50 border border-sky-200 px-4 py-2.5 text-xs text-sky-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            Showing inventory for <strong>{selectedSupplier.name}</strong> ({selectedSupplier.location})
          </span>
          <button type="button" onClick={onClearSupplierFilter} className="rounded border border-sky-300 bg-white px-2.5 py-1 font-medium text-sky-800 hover:bg-sky-100 cursor-pointer">
            Show All Factories
          </button>
        </div>
      )}

      <div className="rounded-lg bg-white border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <IconSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search name, part #, specs..." aria-label="Filter inventory" className="w-full rounded-md border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600" />
          </div>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filter by category" className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600">
            <option value="All">All Categories</option>
            {PART_CATEGORIES.map((cat) => (<option key={cat} value={cat}>{cat}</option>))}
          </select>
          <select value={conditionFilter} onChange={(e) => setConditionFilter(e.target.value)} aria-label="Filter by condition" className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600">
            <option value="All">All Conditions</option>
            {PART_CONDITIONS.map((cond) => (<option key={cond} value={cond}>{cond}</option>))}
          </select>
          <button type="button" onClick={onOpenAddPart} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 shrink-0 cursor-pointer">
            <IconPlus className="w-4 h-4" />Add Spare Part
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="inline-flex rounded-md border border-slate-200 p-0.5 bg-slate-50">
            {[{ id: 'all', label: 'All Stock' }, { id: 'mine', label: 'My Factory' }, { id: 'nearby', label: 'Nearby Suppliers' }].map((tab) => (
              <button key={tab.id} type="button" onClick={() => { if (onClearSupplierFilter) onClearSupplierFilter(); setScopeFilter(tab.id) }} className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${!supplierFilterId && scopeFilter === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>{tab.label}</button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>Showing <strong className="text-slate-800">{filteredParts.length}</strong> of {inventory.length} parts</span>
            {hasActiveFilters && (<button type="button" onClick={clearFilters} className="text-sky-700 hover:underline font-medium cursor-pointer">Clear filters</button>)}
          </div>
        </div>
      </div>

      {filteredParts.length === 0 ? (
        <div className="rounded-lg bg-white border border-slate-200 p-10 text-center">
          <p className="text-sm font-medium text-slate-800">No spare parts match your filters.</p>
          <p className="text-xs text-slate-500 mt-1">Try clearing search filters or add a new spare part to your inventory.</p>
          <button type="button" onClick={clearFilters} className="mt-4 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">Reset Filters</button>
        </div>
      ) : (
        <div className="rounded-lg bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="hidden xl:block overflow-x-auto">
            <table className="w-full text-left border-collapse table-auto">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-3">Part Name &amp; Specs</th>
                  <th className="py-3 px-3">Part #</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-2 text-right">Qty</th>
                  <th className="py-3 px-2">Condition</th>
                  <th className="py-3 px-3">Factory</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredParts.map((part) => {
                  const factory = factoryMap.get(part.factoryId) || { id: part.factoryId, name: part.factoryName, location: part.factoryLocation, distanceKm: 0 }
                  const isMine = part.factoryId === currentFactoryId
                  return (
                    <tr key={part.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 max-w-[205px]">
                        <div className="font-medium text-slate-900 leading-snug">{part.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate" title={part.specs}>{part.specs}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-700 whitespace-nowrap">{part.partNumber}</td>
                      <td className="py-3 px-3 text-xs text-slate-700">{part.category}</td>
                      <td className="py-3 px-2 text-right font-semibold text-slate-900 tabular-nums">{part.quantity}</td>
                      <td className="py-3 px-2 whitespace-nowrap"><ConditionBadge condition={part.condition} /></td>
                      <td className="py-3 px-3 max-w-[185px]">
                        <div className="text-xs font-medium text-slate-800 truncate" title={factory.name}>{factory.name}</div>
                        <div className="flex flex-wrap items-center gap-1 mt-0.5">
                          <span className="text-[11px] text-slate-500 whitespace-nowrap">{isMine ? 'Internal' : `${factory.distanceKm} km`}</span>
                          {part.isSimulated && <SimulatedBadge label="Simulated" />}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        {renderActionCell(part, factory, isMine, false)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="xl:hidden divide-y divide-slate-100">
            {filteredParts.map((part) => {
              const factory = factoryMap.get(part.factoryId) || { id: part.factoryId, name: part.factoryName, location: part.factoryLocation }
              const isMine = part.factoryId === currentFactoryId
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
                    <span className="text-slate-700">{part.category} · <strong>Qty {part.quantity}</strong></span>
                    {part.isSimulated && <SimulatedBadge label="Simulated" />}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <span className="text-xs text-slate-600">{factory.name}</span>
                    {renderActionCell(part, factory, isMine, true)}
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