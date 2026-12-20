import { useEffect, useState } from 'react'
import { IconClose, IconWarning } from './Icons.jsx'
import { SimulatedBadge } from './StatusBadge.jsx'

export default function RequestModal({ target, onClose, onConfirmRequest }) {
  const [quantity, setQuantity] = useState('1')
  const [urgency, setUrgency] = useState('Urgent')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (target) {
      setQuantity('1')
      setUrgency(target.matchType === 'exact' ? 'Urgent' : 'Standard')
      setNote('')
      setError('')
    }
  }, [target])

  if (!target) return null

  const { part, factory, matchType } = target

  function handleSubmit(event) {
    event.preventDefault()
    const qty = Number(quantity)
    if (!Number.isInteger(qty) || qty < 1 || qty > part.quantity) {
      setError(`Enter a whole number between 1 and ${part.quantity}.`)
      return
    }
    onConfirmRequest({
      part,
      factory,
      quantity: qty,
      urgency,
      note:
        note.trim() ||
        `Requesting ${qty} unit(s) of ${part.partNumber} from ${factory.name}.`,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/50" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-modal-title"
        className="relative z-10 w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="request-modal-title" className="text-base font-semibold text-slate-900">
              Send Spare-Part Request
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">To {factory.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            aria-label="Close modal"
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-900">{part.name}</span>
              <SimulatedBadge label="Simulated" />
            </div>
            <div className="mt-1 text-xs font-mono text-slate-600">{part.partNumber}</div>
            <div className="mt-1 text-xs text-slate-500">
              Available: {part.quantity} · {part.condition} · {factory.location}
            </div>
          </div>

          {matchType === 'potential' && (
            <div className="flex items-start gap-2 rounded-md bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              <IconWarning className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                This is a <strong>Potential Match</strong>. Please confirm technical specifications
                with the supplier before finalizing pickup or installation.
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-md bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="req-qty" className="block text-xs font-medium text-slate-700 mb-1">
                Quantity (max {part.quantity})
              </label>
              <input
                type="number"
                min="1"
                max={part.quantity}
                step="1"
                id="req-qty" value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value)
                  if (error) setError('')
                }}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>

            <div>
              <label htmlFor="req-urgency" className="block text-xs font-medium text-slate-700 mb-1">Urgency</label>
              <select
                id="req-urgency" value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              >
                <option value="Standard">Standard</option>
                <option value="Urgent">Urgent</option>
                <option value="Line Down">Line Down</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="req-note" className="block text-xs font-medium text-slate-700 mb-1">
              Note to Supplier
            </label>
            <textarea
              rows={3}
              id="req-note" value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Include required specs to confirm, pickup time, or machine details..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800 cursor-pointer"
            >
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}