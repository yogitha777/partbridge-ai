import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { IconFactory, IconWarning } from '../components/Icons.jsx'

export default function AuthPage() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [factoryName, setFactoryName] = useState('')
  const [factoryType, setFactoryType] = useState('Factory')
  const [location, setLocation] = useState('Auto Nagar, Visakhapatnam')

  function fillDemoAccount() {
    setMode('login')
    setEmail('demo@vizagprecision.example')
    setPassword('DemoPass@2026')
    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await login(email.trim(), password)
      } else {
        await register({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
          factory_name: factoryName.trim(),
          factory_type: factoryType,
          location: location.trim(),
        })
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <section className="order-2 lg:order-1 lg:w-5/12 bg-slate-900 text-slate-100 p-6 sm:p-8 lg:p-12 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-600 text-white font-bold">
              PB
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight">PartBridge AI</div>
              <div className="text-xs text-slate-400">
                Intelligent Industrial Spare-Part Discovery Network
              </div>
            </div>
          </div>

          <h1 className="mt-6 lg:mt-10 text-2xl lg:text-3xl font-bold tracking-tight leading-tight text-white">
            Reduce downtime by sourcing compatible spare parts nearby.
          </h1>
          <p className="mt-3 lg:mt-4 text-sm text-slate-300 leading-relaxed">
            Connect with local factories, industrial dealers, and repair shops across Auto Nagar,
            Visakhapatnam. Powered by FastAPI, SQLite persistence, and in-memory JWT Bearer
            authentication.
          </p>

          <div className="mt-6 lg:mt-8 space-y-2.5 lg:space-y-3 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
              No paid API keys required — local-first architecture
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              JWT access tokens held strictly in frontend memory
            </div>
            <div className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Simulated demo records clearly separated from real factories
            </div>
          </div>
        </div>

        <p className="mt-8 lg:mt-10 text-[11px] text-slate-500">
          Demo Hub · Auto Nagar, Visakhapatnam
        </p>
      </section>

      <section className="order-1 lg:order-2 flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-sm p-5 sm:p-8">
          <div className="lg:hidden flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-100">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white font-bold text-xs">
              PB
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">PartBridge AI</div>
              <div className="text-[11px] text-slate-500">Auto Nagar Hub, Visakhapatnam</div>
            </div>
          </div>

          <div className="flex rounded-md border border-slate-200 p-0.5 bg-slate-50 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError('')
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError('')
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Register Factory
            </button>
          </div>

          <h2 className="text-lg font-semibold text-slate-900">
            {mode === 'login' ? 'Sign in to your factory account' : 'Create a factory account'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {mode === 'login'
              ? 'Access live SQLite inventory, supplier discovery, and requests.'
              : 'Registered factories are flagged as unverified real accounts.'}
          </p>

          {error && (
            <div className="mt-4 rounded-md bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-full-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-full-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Priya Nair"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
                  />
                </div>
                <div>
                  <label htmlFor="auth-factory-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Factory / Business Name
                  </label>
                  <input
                    id="auth-factory-name"
                    type="text"
                    required
                    value={factoryName}
                    onChange={(e) => setFactoryName(e.target.value)}
                    placeholder="e.g., Coastal Gears Pvt Ltd"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-factory-type" className="block text-xs font-medium text-slate-700 mb-1">
                      Type
                    </label>
                    <select
                      id="auth-factory-type"
                      value={factoryType}
                      onChange={(e) => setFactoryType(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
                    >
                      <option value="Factory">Factory</option>
                      <option value="Partner Factory">Partner Factory</option>
                      <option value="Industrial Dealer">Industrial Dealer</option>
                      <option value="Repair Shop">Repair Shop</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="auth-location" className="block text-xs font-medium text-slate-700 mb-1">
                      Location
                    </label>
                    <input
                      id="auth-location"
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@factory.example"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 8 characters (max 72 bytes)' : 'Enter password'}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-1 focus:ring-sky-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Register & Sign In'}
            </button>
          </form>

          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <div className="flex items-start gap-2">
              <IconWarning className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="font-semibold">Simulated Demo Account (Local Only)</div>
                <p className="mt-0.5 text-[11px] text-amber-800">
                  Explore as <strong>Vizag Precision Works</strong>{' '}
                  (<span className="font-mono">demo@vizagprecision.example</span>).
                </p>
                <button
                  type="button"
                  onClick={fillDemoAccount}
                  className="mt-2 inline-flex items-center gap-1.5 rounded border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <IconFactory className="w-3.5 h-3.5" />
                  Fill Demo Credentials
                </button>
              </div>
            </div>
          </div>

          <p className="mt-4 text-[11px] text-center text-slate-400">
            JWT access tokens stay in memory only — refreshing signs you out.
          </p>
        </div>
      </section>
    </div>
  )
}