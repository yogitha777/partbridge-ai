import { useEffect, useState } from 'react'
import { CURRENT_FACTORY_ID } from '../data/simulatedData.js'
import { searchSparePartsPreview } from '../utils/matchingPreview.js'
import { IconMapPin, IconSearch, IconWarning } from '../components/Icons.jsx'
import {
  ConditionBadge,
  MatchTypeBadge,
  SimulatedBadge,
} from '../components/StatusBadge.jsx'

const SAMPLE_QUERIES = [
  'SKF-6205-2RS',
  '25mm sealed bearing',
  '5/2 solenoid valve 24V',
  '24V DC relay',
  'hydraulic seal 50mm',
  '2.2 kW 415V motor',
]

export default function FindPartsPage({ inventory, factories, onRequestPart }) {
  const [inputValue, setInputValue] = useState('SKF-6205-2RS')
  const [submittedQuery, setSubmittedQuery] = useState('SKF-6205-2RS')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(() =>
    searchSparePartsPreview('SKF-6205-2RS', inventory, factories),
  )

  useEffect(() => {
    if (!submittedQuery.trim()) {
      setResults([])
      return
    }
    setResults(searchSparePartsPreview(submittedQuery, inventory, factories))
  }, [inventory, factories, submittedQuery])

  function runSearch(query) {
    const next = query.trim()
    setInputValue(query)
    if (!next) {
      setSubmittedQuery('')
      setResults([])
      return
    }
    setLoading(true)
    window.setTimeout(() => {
      setSubmittedQuery(next)
      setResults(searchSparePartsPreview(next, inventory, factories))
      setLoading(false)
    }, 220)
  }

  function handleSubmit(event) {
    event.preventDefault()
    runSearch(inputValue)
  }

  const exactCount = results.filter((r) => r.matchType === 'exact').length
  const potentialCount = results.filter((r) => r.matchType === 'potential').length

  return (
    <div className="space-y-5">
      <section className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          Search Nearby Spare Parts
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Enter a part number, component name, or technical description (bore size, voltage,
          pressure, mounting). Preview search uses local sample rules — Python spec-based matching
          arrives in Phase 5.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <IconSearch className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="e.g., SKF-6205-2RS, 24V DC 5/2 solenoid valve, or 25mm bearing"
              aria-label="Search spare parts"
              className="w-full rounded-lg border border-slate-300 pl-11 pr-4 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            {loading ? 'Searching...' : 'Search Parts'}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-slate-500">Try:</span>
          {SAMPLE_QUERIES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => runSearch(sample)}
              className={`rounded-full px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                submittedQuery.toLowerCase() === sample.toLowerCase()
                  ? 'bg-sky-50 text-sky-800 border-sky-200 font-medium'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {sample}
            </button>
          ))}
        </div>
      </section>

      <div className="rounded-lg border border-slate-200 bg-slate-100/80 px-4 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Preview Notice:</strong> Exact Match is assigned only to exact part-number
          matches. All other results are marked <strong>Potential Match</strong> and require
          human verification.
        </span>
        <SimulatedBadge label="Simulated Hub Data" />
      </div>

      {loading ? (
        <div className="rounded-lg bg-white border border-slate-200 p-10 text-center">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
          <p className="mt-3 text-xs text-slate-500">
            Scanning simulated Auto Nagar inventory...
          </p>
        </div>
      ) : !submittedQuery ? (
        <div className="rounded-lg bg-white border border-slate-200 p-10 text-center">
          <p className="text-sm font-medium text-slate-800">Enter a search query to begin.</p>
          <p className="text-xs text-slate-500 mt-1">
            Search by part number, name, or technical specs to discover nearby stock.
          </p>
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-lg bg-white border border-slate-200 p-10 text-center">
          <p className="text-sm font-medium text-slate-800">
            No matching parts found for &ldquo;{submittedQuery}&rdquo;.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Try fewer keywords, a base part number (like 6205), or pick one of the sample queries
            above.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              Found <strong className="text-slate-900">{results.length}</strong> result(s) for{' '}
              <strong className="text-slate-900">&ldquo;{submittedQuery}&rdquo;</strong>
            </span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Exact Match: <strong>{exactCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Potential Match: <strong>{potentialCount}</strong>
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {results.map(({ part, factory, matchType, explanation, verificationWarning }) => {
              const isOwnStock = part.factoryId === CURRENT_FACTORY_ID
              const isExact = matchType === 'exact'
              return (
                <article
                  key={`${part.id}-${factory.id}`}
                  className={`rounded-lg bg-white border border-slate-200 shadow-xs p-5 border-l-4 ${
                    isExact ? 'border-l-emerald-500' : 'border-l-amber-500'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <MatchTypeBadge matchType={matchType} />
                        <ConditionBadge condition={part.condition} />
                        <SimulatedBadge label="Simulated" />
                        <span className="text-xs font-mono text-slate-600">{part.partNumber}</span>
                      </div>

                      <div>
                        <h3 className="text-base font-semibold text-slate-900">{part.name}</h3>
                        <p className="text-xs text-slate-600 mt-0.5">{part.specs}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span className="font-medium text-slate-800">{factory.name}</span>
                        <span className="inline-flex items-center gap-1">
                          <IconMapPin className="w-3.5 h-3.5 text-slate-400" />
                          {factory.location}
                        </span>
                        {!isOwnStock && (
                          <span className="font-mono text-[11px] text-slate-500">
                            {factory.distanceKm} km · {factory.responseTime}
                          </span>
                        )}
                      </div>

                      <div
                        className={`rounded-md p-3 text-xs ${
                          isExact
                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                            : 'bg-slate-50 border border-slate-200 text-slate-700'
                        }`}
                      >
                        <div className="font-semibold mb-0.5">Compatibility Explanation</div>
                        <p>{explanation}</p>
                      </div>

                      {!isExact ? (
                        <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
                          <IconWarning className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-semibold">Human Verification Required</div>
                            <p className="mt-0.5">{verificationWarning}</p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500">{verificationWarning}</p>
                      )}
                    </div>

                    <div className="flex md:flex-col items-center md:items-end justify-between gap-3 shrink-0 md:min-w-[140px] border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-4">
                      <div className="md:text-right">
                        <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
                          Available Qty
                        </div>
                        <div className="text-2xl font-bold text-slate-900 tabular-nums">
                          {part.quantity}
                        </div>
                        {part.unitPriceInr > 0 && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            Est. INR {part.unitPriceInr.toLocaleString('en-IN')}/unit
                          </div>
                        )}
                      </div>

                      {isOwnStock ? (
                        <span className="rounded-md bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">
                          In Your Stock
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRequestPart({ part, factory, matchType })}
                          className={`rounded-md px-4 py-2 text-xs font-medium text-white cursor-pointer ${
                            isExact
                              ? 'bg-emerald-700 hover:bg-emerald-800'
                              : 'bg-amber-700 hover:bg-amber-800'
                          }`}
                        >
                          Request Part
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}