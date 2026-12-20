import { IconCheckCircle, IconClose } from './Icons.jsx'

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg bg-slate-900 text-white shadow-lg border border-slate-700 px-4 py-3 flex items-start gap-3"
    >
      <IconCheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
      <div className="text-xs leading-relaxed flex-1">
        <div className="font-semibold text-white">{toast.title}</div>
        {toast.message && <div className="text-slate-300 mt-0.5">{toast.message}</div>}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="text-slate-400 hover:text-white cursor-pointer"
        aria-label="Dismiss notification"
      >
        <IconClose className="w-4 h-4" />
      </button>
    </div>
  )
}