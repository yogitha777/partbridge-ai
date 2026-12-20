import { useState } from 'react'
import {
  CURRENT_FACTORY_ID,
  PART_CATEGORIES,
  PART_CONDITIONS,
  SIMULATED_FACTORIES,
} from '../data/simulatedData.js'
import { IconClose } from './Icons.jsx'

const EMPTY_FORM = {
  name: '',
  partNumber: '',
  category: PART_CATEGORIES[0],
  quantity: '1',
  condition: 'New',
  factoryId: CURRENT_FACTORY_ID,
  unitPriceInr: '',
  specs: '',
}

export default function AddPartModal({ isOpen, onClose, onAddPart }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')

  if (!isOpen) return null

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (error) setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    const qty = Number(form.quantity)
    const price = form.unitPriceInr ? Number(form.unitPriceInr) : 0

    if (!form.name.trim() || !form.partNumber.trim()) {
      setError('Part name and part number are required.')
      return
    }
    if (!Number.isInteger(qty) || qty < 1) {
      setError('Quantity must be a whole number of at least 1.')
      return
    }
    if (form.unitPriceInr && (Number.isNaN(price) || price < 0)) {
      setError('Unit price must be a non-negative number.')
      return
    }

    onAddPart({
      name: form.name.trim(),
      partNumber: form.partNumber.trim().toUpperCase(),
      category: form.category,
      quantity: qty,
      condition: form.condition,
      factoryId: form.factoryId,
      unitPriceInr: price,
      specs: form.specs.trim() || 'Specifications pending entry',
      keywords: [
        ...form.name.toLowerCase().split(/\s+/),
        form.partNumber.toLowerCase(),
        form.category.toLowerCase(),
        ...form.specs.toLowerCase().split(/[\s,|]+/),
      ].filter((w) => w.length >= 2),
      isSimulated: true,
    })

    setForm(EMPTY_FORM)
    setError('')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-950/50" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-part-title"
        className="relative z-10 w-full max-w-lg rounded-xl bg-white border border-slate-200 shadow-xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="add-part-title" className="text-base font-semibold text-slate-900">
              Add Spare Part
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adds to session inventory only (persisted via backend API in Phase 4).
            </p>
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
          {error && (
            <div className="rounded-md bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Part Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="e.g., Tapered Roller Bearing"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Part Number *
              </label>
              <input
                type="text"
                value={form.partNumber}
                onChange={(e) => handleChange('partNumber', e.target.value)}
                placeholder="e.g., SKF-30205"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              >
                {PART_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Quantity *</label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.quantity}
                onChange={(e) => handleChange('quantity', e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Condition</label>
              <select
                value={form.condition}
                onChange={(e) => handleChange('condition', e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              >
                {PART_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Factory (Simulated)
              </label>
              <select
                value={form.factoryId}
                onChange={(e) => handleChange('factoryId', e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              >
                {SIMULATED_FACTORIES.map((fac) => (
                  <option key={fac.id} value={fac.id}>
                    {fac.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Est. Unit Price (INR)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.unitPriceInr}
                onChange={(e) => handleChange('unitPriceInr', e.target.value)}
                placeholder="Optional"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Technical Specifications
              </label>
              <input
                type="text"
                value={form.specs}
                onChange={(e) => handleChange('specs', e.target.value)}
                placeholder="e.g., ID 25 mm | OD 52 mm | Width 16.25 mm | Steel cage"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>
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
              className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              Save to Inventory
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}