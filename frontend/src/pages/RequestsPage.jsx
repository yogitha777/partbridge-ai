import { useMemo, useState } from 'react'
import { REQUEST_STATUSES } from '../data/simulatedData.js'
import {
  RequestStatusBadge,
  SimulatedBadge,
  UrgencyBadge,
} from '../components/StatusBadge.jsx'

export default function RequestsPage({ requests, onUpdateRequestStatus }) {
  const [directionTab, setDirectionTab] = useState('all')
  const [statusFilter, setStatusFilter] = useState('All')

  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      if (directionTab !== 'all' && req.direction !== directionTab) return false
      if (statusFilter !== 'All' && req.status !== statusFilter) return false
      return true
    })
  }, [requests, directionTab, statusFilter])

  const counts = useMemo(() => {
    return {
      all: requests.length,
      incoming: requests.filter((r) => r.direction === 'incoming').length,
      outgoing: requests.filter((r) => r.direction === 'outgoing').length,
    }
  }, [requests])

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-white border border-slate-200 p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-slate-200 p-0.5 bg-slate-50 self-start">
          {[
            { id: 'all', label: `All (${counts.all})` },
            { id: 'incoming', label: `Received (${counts.incoming})` },
            { id: 'outgoing', label: `Sent (${counts.outgoing})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDirectionTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                directionTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {['All', ...REQUEST_STATUSES].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                statusFilter === status
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <div className="rounded-lg bg-white border border-slate-200 p-10 text-center">
          <p className="text-sm font-medium text-slate-800">No requests match this view.</p>
          <p className="text-xs text-slate-500 mt-1">
            Try switching tabs or submit a new request from Find Spare Parts.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req) => (
            <div
              key={req.id}
              className="rounded-lg bg-white border border-slate-200 shadow-xs p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-900">{req.id}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-medium border ${
                      req.direction === 'incoming'
                        ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {req.direction === 'incoming' ? 'Received' : 'Sent'}
                  </span>
                  <RequestStatusBadge status={req.status} />
                  <UrgencyBadge urgency={req.urgency} />
                  <SimulatedBadge label="Simulated" />
                </div>

                <div className="text-sm font-semibold text-slate-900">
                  {req.partName}{' '}
                  <span className="font-mono text-xs font-normal text-slate-500">
                    ({req.partNumber})
                  </span>
                </div>

                <div className="text-xs text-slate-600">
                  {req.direction === 'incoming' ? 'Requested by ' : 'Sent to '}
                  <strong className="text-slate-800">{req.counterpartyName}</strong> · Qty{' '}
                  <strong>{req.quantity}</strong> · {req.createdAt}
                </div>

                {req.note && <p className="text-xs text-slate-500">{req.note}</p>}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {req.direction === 'incoming' && req.status === 'Pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onUpdateRequestStatus(req.id, 'Accepted')}
                      className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 cursor-pointer"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateRequestStatus(req.id, 'Rejected')}
                      className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      Reject
                    </button>
                  </>
                )}
                {req.status === 'Accepted' && (
                  <button
                    type="button"
                    onClick={() => onUpdateRequestStatus(req.id, 'Completed')}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}