import { IconCheckCircle, IconClose, IconWarning } from './Icons.jsx'

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null

  const isError = toast.variant === 'error'

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={`fixed bottom-4 right-4 z-50 max-w-sm rounded-lg shadow-lg border px-4 py-3 flex items-start gap-3 ${
        isError
          ? 'bg-rose-950 text-rose-50 border-rose-700'
          : 'bg-slate-900 text-white border-slate-700'
      }`}
    >
      {isError ? (
        <IconWarning className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
      ) : (
        <IconCheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
      )}
      <div className="text-xs leading-relaxed flex-1">
        <div className="font-semibold text-white">{toast.title}</div>
        {toast.message && (
          <div className={isError ? 'text-rose-100 mt-0.5' : 'text-slate-300 mt-0.5'}>
            {toast.message}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className={isError ? 'text-rose-300 hover:text-white cursor-pointer' : 'text-slate-400 hover:text-white cursor-pointer'}
        aria-label="Dismiss notification"
      >
        <IconClose className="w-4 h-4" />
      </button>
    </div>
  )
}