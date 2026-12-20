import { useCallback, useEffect, useState } from 'react'
import { inventoryApi } from '../services/apiClient.js'
import { IconMapPin, IconSearch, IconWarning } from '../components/Icons.jsx'
import { ConditionBadge, MatchTypeBadge, SimulatedBadge } from '../components/StatusBadge.jsx'

const SAMPLE_QUERIES = [
  'SKF-6205-2RS',
  'Deep Groove Ball Bearing ID 25 mm OD 52 mm Width 15 mm 2RS',
  '2.2 kW 415 V 1440 RPM B3 foot mount motor',
  '24V DC DPDT relay',
  '5/2 solenoid valve 24V DC G1/4',
  'hydraulic rod seal 50mm 65mm',
]

function MatchCard({ match, currentFactoryId, onRequestPart }) {
  const {
    part,
    factory,
    matchType,
    score,
    explanation,
    humanVerificationRequired,
    verificationWarning,
    matchedSpecs,
    conflictingSpecs,
    missingSpecs,
  } = match

  const isOwnStock = part.factoryId === currentFactoryId
  const isExact = matchType === 'exact'
  const hasConflict = conflictingSpecs.length > 0

  return (
    <article
      className={`rounded-lg bg-white border border-slate-200 shadow-xs p-5 border-l-4 ${
        isExact ? 'border-l-emerald-500' : hasConflict ? 'border-l-rose-500' : 'border-l-amber-500'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-2.5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <MatchTypeBadge matchType={matchType} />
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold border ${
                isExact
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : hasConflict
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              Score {score}/100
            </span>
            <ConditionBadge condition={part.condition} />
            {part.isSimulated && <SimulatedBadge label="Simulated" />}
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

          {(matchedSpecs.length > 0 || conflictingSpecs.length > 0 || missingSpecs.length > 0) && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {matchedSpecs.map((s) => (
                <span
                  key={`m-${s.attribute}`}
                  className="inline-flex items-center rounded px-2 py-0.5 text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200"
                  title={s.reason}
                >
                  ✓ {s.label}: {s.item_value}
                </span>
              ))}
              {conflictingSpecs.map((s) => (
                <span
                  key={`c-${s.attribute}`}
                  className="inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium bg-rose-50 text-rose-800 border border-rose-200"
                  title={s.reason}
                >
                  ✕ {s.label}: {s.query_value} vs {s.item_value}
                </span>
              ))}
              {missingSpecs.map((s) => (
                <span
                  key={`u-${s.attribute}`}
                  className="inline-flex items-center rounded px-2 py-0.5 text-[11px] bg-slate-100 text-slate-700 border border-slate-300"
                  title={s.reason}
                >
                  ? {s.label}: not recorded
                </span>
              ))}
            </div>
          )}

          <div
            className={`rounded-md p-3 text-xs ${
              isExact
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                : hasConflict
                  ? 'bg-rose-50 border border-rose-200 text-rose-900'
                  : 'bg-slate-50 border border-slate-200 text-slate-700'
            }`}
          >
            <div className="font-semibold mb-0.5">Compatibility Explanation</div>
            <p>{explanation}</p>
          </div>

          {humanVerificationRequired ? (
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
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">Available Qty</div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{part.quantity}</div>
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
                isExact ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-amber-700 hover:bg-amber-800'
              }`}
            >
              Request Part
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export default function FindPartsPage({ currentFactoryId, onRequestPart }) {
  const [inputValue, setInputValue] = useState('SKF-6205-2RS')
  const [submittedQuery, setSubmittedQuery] = useState('SKF-6205-2RS')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [response, setResponse] = useState(null)

  const executeSearch = useCallback(async (query) => {
    const cleaned = (query || '').trim()
    setInputValue(query)
    setError('')
    if (!cleaned) {
      setSubmittedQuery('')
      setResponse(null)
      return
    }
    setLoading(true)
    setSubmittedQuery(cleaned)
    try {
      const data = await inventoryApi.matches(cleaned)
      setResponse(data)
    } catch (err) {
      setError(err.message || 'Unable to run matching search.')
      setResponse(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    executeSearch('SKF-6205-2RS')
  }, [executeSearch])

  function handleSubmit(event) {
    event.preventDefault()
    executeSearch(inputValue)
  }

  const matches = response?.matches || []
  const exactMatches = matches.filter((m) => m.matchType === 'exact')
  const potentialMatches = matches.filter((m) => m.matchType === 'potential')

  return (
    <div className="space-y-5">
      <section className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            AI-Assisted Spare-Part Discovery
          </h2>
          <span className="inline-flex items-center rounded-full bg-sky-50 text-sky-800 border border-sky-200 px-2.5 py-0.5 text-[11px] font-medium">
            Offline Python Spec Matcher (No Paid API)
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Compares technical specifications (dimensions, voltage, power, RPM, mounting, poles,
          ports) against live SQLite inventory. Similar names never imply compatibility on their own.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <IconSearch className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="e.g., SKF-6205-2RS or Deep Groove Ball Bearing ID 25 mm OD 52 mm Width 15 mm 2RS"
              aria-label="Search spare parts"
              className="w-full rounded-lg border border-slate-300 pl-11 pr-4 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 shrink-0 cursor-pointer"
          >
            {loading ? 'Matching...' : 'Search Parts'}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-slate-500">Try:</span>
          {SAMPLE_QUERIES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => executeSearch(sample)}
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

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => executeSearch(submittedQuery || inputValue)}
            className="rounded border border-rose-300 bg-white px-2.5 py-1 font-medium hover:bg-rose-100 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-lg bg-white border border-slate-200 p-10 text-center">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
          <p className="mt-3 text-xs text-slate-500">
            Comparing technical specifications across Auto Nagar SQLite inventory...
          </p>
        </div>
      ) : !submittedQuery ? (
        <div className="rounded-lg bg-white border border-slate-200 p-10 text-center">
          <p className="text-sm font-medium text-slate-800">Enter a search query to begin.</p>
          <p className="text-xs text-slate-500 mt-1">
            Include part numbers or critical specs for the most accurate safety classification.
          </p>
        </div>
      ) : matches.length === 0 ? (
        <div className="rounded-lg bg-white border border-slate-200 p-10 text-center">
          <p className="text-sm font-medium text-slate-800">
            {response?.message || `No matching parts found for "${submittedQuery}".`}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Try a different part number, fewer keywords, or one of the example queries above.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-slate-100/80 px-4 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
            <span>{response?.message}</span>
            <div className="flex items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Exact: <strong>{exactMatches.length}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Potential: <strong>{potentialMatches.length}</strong>
              </span>
            </div>
          </div>

          {exactMatches.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Exact Part-Number Matches ({exactMatches.length})
              </h3>
              {exactMatches.map((match) => (
                <MatchCard
                  key={`exact-${match.part.id}`}
                  match={match}
                  currentFactoryId={currentFactoryId}
                  onRequestPart={onRequestPart}
                />
              ))}
            </section>
          )}

          {potentialMatches.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                Potential Alternatives — Human Verification Required ({potentialMatches.length})
              </h3>
              {potentialMatches.map((match) => (
                <MatchCard
                  key={`pot-${match.part.id}`}
                  match={match}
                  currentFactoryId={currentFactoryId}
                  onRequestPart={onRequestPart}
                />
              ))}
            </section>
          )}
        </div>
      )}
    </div>
  )
}