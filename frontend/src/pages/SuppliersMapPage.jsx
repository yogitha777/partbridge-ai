import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { IconFactory, IconMapPin, IconWarning } from '../components/Icons.jsx'
import { SimulatedBadge } from '../components/StatusBadge.jsx'

const DEFAULT_CENTER = [17.6838, 83.2055]

function verificationLabel(factory) {
  if (factory.isSimulated) return 'Simulated Demo Supplier'
  if (factory.verificationStatus === 'VERIFIED') return 'Verified Supplier'
  return 'Registered (Unverified)'
}

function createPinIcon(isCurrent, isSimulated) {
  const bg = isCurrent ? '#0284c7' : isSimulated ? '#d97706' : '#0f172a'
  const ring = isCurrent ? 'rgba(2,132,199,0.28)' : isSimulated ? 'rgba(217,119,6,0.22)' : 'rgba(15,23,42,0.18)'
  const label = isCurrent ? 'YOU' : isSimulated ? 'SIM' : 'SUP'
  return L.divIcon({
    className: 'partbridge-marker',
    html: `<div style="display:flex;align-items:center;justify-content:center;min-width:34px;height:28px;padding:0 6px;border-radius:999px;background:${bg};color:#fff;font-size:10px;font-weight:700;letter-spacing:0.04em;border:2px solid #fff;box-shadow:0 0 0 5px ${ring},0 3px 8px rgba(15,23,42,0.28);">${label}</div>`,
    iconSize: [38, 28],
    iconAnchor: [19, 14],
    popupAnchor: [0, -14],
  })
}

export default function SuppliersMapPage({
  currentFactoryId,
  factories,
  inventory,
  onViewSupplierInventory,
}) {
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const [tilesLoaded, setTilesLoaded] = useState(false)
  const [tileError, setTileError] = useState(false)
  const [selectedFactoryId, setSelectedFactoryId] = useState(null)

  const partsCountByFactory = useMemo(() => {
    const map = new Map()
    for (const item of inventory) {
      map.set(item.factoryId, (map.get(item.factoryId) || 0) + 1)
    }
    return map
  }, [inventory])

  const unitsCountByFactory = useMemo(() => {
    const map = new Map()
    for (const item of inventory) {
      map.set(item.factoryId, (map.get(item.factoryId) || 0) + item.quantity)
    }
    return map
  }, [inventory])

  const mappableFactories = useMemo(
    () => factories.filter((f) => typeof f.lat === 'number' && typeof f.lng === 'number'),
    [factories],
  )

  useEffect(() => {
    if (!mapContainerRef.current) return undefined

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove()
      mapInstanceRef.current = null
    }

    setTilesLoaded(false)
    setTileError(false)

    const currentFac = mappableFactories.find((f) => f.id === currentFactoryId)
    const center = currentFac ? [currentFac.lat, currentFac.lng] : DEFAULT_CENTER

    const map = L.map(mapContainerRef.current, {
      center,
      zoom: 14,
      scrollWheelZoom: true,
    })
    mapInstanceRef.current = map

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    })

    let errorCount = 0
    tileLayer.on('load', () => {
      setTilesLoaded(true)
    })
    tileLayer.on('tileerror', () => {
      errorCount += 1
      if (errorCount >= 2) {
        setTileError(true)
        setTilesLoaded(true)
      }
    })
    tileLayer.addTo(map)

    const bounds = []
    for (const factory of mappableFactories) {
      const isCurrent = factory.id === currentFactoryId
      const partsCount = partsCountByFactory.get(factory.id) || 0
      const marker = L.marker([factory.lat, factory.lng], {
        icon: createPinIcon(isCurrent, factory.isSimulated),
      }).addTo(map)

      const popupEl = document.createElement('div')
      popupEl.style.minWidth = '210px'
      popupEl.style.fontFamily = 'system-ui, sans-serif'

      const statusText = isCurrent
        ? `Your Factory · ${verificationLabel(factory)}`
        : verificationLabel(factory)

      popupEl.innerHTML = `
        <div style="font-size:13px;font-weight:700;color:#0f172a;margin-bottom:2px;"></div>
        <div style="font-size:11px;color:#475569;margin-bottom:4px;"></div>
        <div style="font-size:11px;color:#64748b;margin-bottom:6px;"></div>
        <div style="font-size:11px;color:#0f172a;margin-bottom:4px;">Available spare parts: <strong>${partsCount}</strong></div>
        <div style="font-size:10px;font-weight:600;color:${factory.isSimulated ? '#92400e' : '#0369a1'};background:${factory.isSimulated ? '#fffbeb' : '#f0f9ff'};border:1px solid ${factory.isSimulated ? '#fde68a' : '#bae6fd'};padding:2px 6px;border-radius:4px;display:inline-block;margin-bottom:8px;"></div>
        <div><button type="button" data-view-inv="true" style="width:100%;background:#0f172a;color:#fff;border:none;border-radius:6px;padding:10px 12px;min-height:42px;font-size:12px;font-weight:600;cursor:pointer;">View Available Inventory →</button></div>
      `
      popupEl.children[0].textContent = factory.name
      popupEl.children[1].textContent = factory.type
      popupEl.children[2].textContent = factory.location
      popupEl.children[4].textContent = statusText

      const btn = popupEl.querySelector('[data-view-inv="true"]')
      if (btn) {
        btn.addEventListener('click', () => {
          onViewSupplierInventory(factory.id)
        })
      }

      marker.bindPopup(popupEl)
      marker.on('click', () => setSelectedFactoryId(factory.id))
      bounds.push([factory.lat, factory.lng])
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 15 })
    }

    // Ensure proper Leaflet sizing after layout paint
    window.setTimeout(() => map.invalidateSize(), 120)

    return () => {
      map.remove()
      mapInstanceRef.current = null
    }
  }, [mappableFactories, currentFactoryId, partsCountByFactory, onViewSupplierInventory])

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
        <IconWarning className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p>
          <strong>SIMULATED SUPPLIER LOCATIONS:</strong> Markers around Auto Nagar, Visakhapatnam
          use coordinates stored in the local SQLite database for demonstration only. They do{' '}
          <strong>not</strong> represent verified real factories or live dealer stock.
        </p>
      </div>

      <section className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Auto Nagar, Visakhapatnam — Supplier Map
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Powered by Leaflet + OpenStreetMap (zero paid API keys). Click a marker for details.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-600" />
              Your Factory (YOU)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
              Simulated Supplier (SIM)
            </span>
          </div>
        </div>

        <div className="relative h-[420px] w-full bg-slate-100">
          {!tilesLoaded && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-100/90 text-xs text-slate-600 pointer-events-none">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
              <span className="mt-2">Loading OpenStreetMap tiles...</span>
            </div>
          )}

          {tileError && (
            <div className="absolute top-3 left-3 right-3 z-[500] rounded-md bg-amber-50 border border-amber-300 px-3 py-2 text-xs text-amber-900 shadow-sm">
              OpenStreetMap tiles could not load right now (check internet access or tile server).
              Supplier coordinates and inventory actions remain available in the directory below.
            </div>
          )}

          <div ref={mapContainerRef} className="h-full w-full z-0" aria-label="Nearby suppliers map" />
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Registered Locations ({factories.length})
          </h3>
          <SimulatedBadge label="SQLite Coordinates" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {factories.map((factory) => {
            const isCurrent = factory.id === currentFactoryId
            const partsCount = partsCountByFactory.get(factory.id) || 0
            const unitsCount = unitsCountByFactory.get(factory.id) || 0
            const isSelected = selectedFactoryId === factory.id
            return (
              <div
                key={factory.id}
                className={`rounded-lg bg-white border p-4 shadow-xs flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-sky-500 ring-1 ring-sky-200'
                    : isCurrent
                      ? 'border-sky-200 bg-sky-50/20'
                      : 'border-slate-200'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <IconFactory
                        className={`w-4 h-4 shrink-0 ${isCurrent ? 'text-sky-600' : 'text-slate-500'}`}
                      />
                      <h4 className="text-sm font-semibold text-slate-900 truncate">
                        {factory.name}
                      </h4>
                    </div>
                    {isCurrent && (
                      <span className="rounded-full bg-sky-100 text-sky-800 border border-sky-200 px-2 py-0.5 text-[10px] font-semibold shrink-0">
                        You
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-slate-600">{factory.type}</div>
                  <div className="text-xs text-slate-500 flex items-start gap-1">
                    <IconMapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                    <span>{factory.location}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <SimulatedBadge label={verificationLabel(factory)} />
                    {typeof factory.lat === 'number' && typeof factory.lng === 'number' && (
                      <span className="font-mono text-[10px] text-slate-400">
                        {factory.lat.toFixed(4)}, {factory.lng.toFixed(4)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="text-xs text-slate-700">
                    <strong>{partsCount}</strong> part(s) · {unitsCount} units
                    {!isCurrent && (
                      <span className="text-slate-400 ml-1">({factory.distanceKm} km)</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewSupplierInventory(factory.id)}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    View Inventory
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}