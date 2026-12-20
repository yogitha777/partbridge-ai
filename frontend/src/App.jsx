import { useCallback, useEffect, useState } from 'react'
import { useAuth } from './context/AuthContext.jsx'
import { factoriesApi, inventoryApi, requestsApi } from './services/apiClient.js'
import Sidebar from './components/Sidebar.jsx'
import TopBar from './components/TopBar.jsx'
import AddPartModal from './components/AddPartModal.jsx'
import RequestModal from './components/RequestModal.jsx'
import Toast from './components/Toast.jsx'
import AuthPage from './pages/AuthPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import InventoryPage from './pages/InventoryPage.jsx'
import FindPartsPage from './pages/FindPartsPage.jsx'
import SuppliersMapPage from './pages/SuppliersMapPage.jsx'
import RequestsPage from './pages/RequestsPage.jsx'
import AnalyticsPage from './pages/AnalyticsPage.jsx'

export default function App() {
  const { user, isAuthenticated, logout } = useAuth()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [supplierFilterId, setSupplierFilterId] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [factories, setFactories] = useState([])
  const [inventory, setInventory] = useState([])
  const [requests, setRequests] = useState([])
  const [activity, setActivity] = useState([])
  const [loadingData, setLoadingData] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [addPartOpen, setAddPartOpen] = useState(false)
  const [requestTarget, setRequestTarget] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = useCallback((title, message, variant = 'success') => setToast({ title, message, variant }), [])

  const loadAllData = useCallback(async () => {
    if (!isAuthenticated) return
    setLoadingData(true)
    setLoadError('')
    try {
      const [facList, invList, reqList] = await Promise.all([
        factoriesApi.list(),
        inventoryApi.list(),
        requestsApi.list(),
      ])
      setFactories(facList)
      setInventory(invList)
      setRequests(reqList)
      setActivity(
        reqList.slice(0, 4).map((r) => ({
          id: `seed-${r.id}`,
          type: r.status === 'Pending' ? 'request' : r.status.toLowerCase(),
          message: `${r.id} (${r.partNumber}) — ${r.status} (${r.counterpartyName}, qty ${r.quantity}).`,
          timestamp: r.createdAt || 'Recent',
        })),
      )
    } catch (err) {
      if (err.status === 401) {
        logout()
        return
      }
      setLoadError(err.message || 'Failed to load data from backend.')
    } finally {
      setLoadingData(false)
    }
  }, [isAuthenticated, logout])

  useEffect(() => {
    if (isAuthenticated) loadAllData()
    else {
      setFactories([])
      setInventory([])
      setRequests([])
      setActivity([])
      setSupplierFilterId(null)
      setActiveTab('dashboard')
    }
  }, [isAuthenticated, loadAllData])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const handleSelectTab = useCallback((tab) => {
    if (tab !== 'inventory') setSupplierFilterId(null)
    setActiveTab(tab)
  }, [])

  const handleViewSupplierInventory = useCallback((factoryId) => {
    setSupplierFilterId(factoryId)
    setActiveTab('inventory')
  }, [])

  if (!isAuthenticated || !user) return <AuthPage />

  const currentFactory = user.factory
  const incomingPendingCount = requests.filter((r) => r.direction === 'incoming' && r.status === 'Pending').length

  async function handleAddPart(newPartData) {
    const created = await inventoryApi.create(newPartData)
    setInventory((prev) => [created, ...prev])
    setActivity((prev) => [{ id: `act-${Date.now()}`, type: 'inventory', message: `Saved ${created.quantity}× ${created.partNumber} (${created.name}) to SQLite.`, timestamp: 'Just now' }, ...prev])
    setSupplierFilterId(null)
    setActiveTab('inventory')
    showToast('Spare part saved', `${created.name} (${created.partNumber}) persisted to database.`)
  }

  async function handleDeletePart(part) {
    try {
      await inventoryApi.remove(part.id)
      setInventory((prev) => prev.filter((item) => item.id !== part.id))
      setActivity((prev) => [{ id: `act-${Date.now()}`, type: 'inventory', message: `Removed ${part.partNumber} (${part.name}) from your inventory.`, timestamp: 'Just now' }, ...prev])
      showToast('Spare part deleted', `${part.partNumber} removed from SQLite.`)
    } catch (err) {
      showToast('Delete failed', err.message || 'Could not delete item.', 'error')
    }
  }

  async function handleConfirmRequest({ part, factory, quantity, urgency, note }) {
    try {
      const created = await requestsApi.create({ partId: part.id, quantity, urgency, note })
      setRequests((prev) => [created, ...prev])
      setActivity((prev) => [{ id: `act-${Date.now()}`, type: 'request', message: `Sent ${urgency.toLowerCase()} request ${created.id} to ${factory.name} for ${quantity}× ${part.partNumber}.`, timestamp: 'Just now' }, ...prev])
      showToast('Request submitted', `${created.id} saved and sent to ${factory.name}.`)
    } catch (err) {
      showToast('Request failed', err.message || 'Could not create request.', 'error')
    }
  }

  async function handleUpdateRequestStatus(req, nextStatus) {
    try {
      const updated = await requestsApi.updateStatus(req.dbId, nextStatus)
      setRequests((prev) => prev.map((row) => (row.dbId === updated.dbId ? updated : row)))
      setActivity((prev) => [{ id: `act-${Date.now()}`, type: nextStatus.toLowerCase(), message: `${updated.id} (${updated.partNumber}) marked ${nextStatus}.`, timestamp: 'Just now' }, ...prev])
      showToast('Request updated', `${updated.id} status persisted as ${nextStatus}.`)
    } catch (err) {
      showToast('Update failed', err.message || 'Could not update request status.', 'error')
    }
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar activeTab={activeTab} onSelectTab={handleSelectTab} incomingPendingCount={incomingPendingCount} currentFactory={currentFactory} userEmail={user.email} onLogout={logout} mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar activeTab={activeTab} onOpenMobile={() => setMobileMenuOpen(true)} onOpenAddPart={() => setAddPartOpen(true)} onNavigateSearch={() => handleSelectTab('search')} />
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {loadError && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center justify-between gap-3">
              <span>{loadError}</span>
              <button type="button" onClick={loadAllData} className="rounded border border-rose-300 bg-white px-2.5 py-1 font-medium hover:bg-rose-100 cursor-pointer">Retry</button>
            </div>
          )}
          {loadingData && inventory.length === 0 ? (
            <div className="rounded-lg bg-white border border-slate-200 p-12 text-center">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
              <p className="mt-3 text-xs text-slate-500">Loading live data from FastAPI...</p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && <DashboardPage currentFactoryId={user.factoryId} inventory={inventory} factories={factories} requests={requests} activity={activity} onNavigate={handleSelectTab} onOpenAddPart={() => setAddPartOpen(true)} />}
              {activeTab === 'inventory' && <InventoryPage currentFactoryId={user.factoryId} factories={factories} inventory={inventory} supplierFilterId={supplierFilterId} onClearSupplierFilter={() => setSupplierFilterId(null)} onOpenAddPart={() => setAddPartOpen(true)} onDeletePart={handleDeletePart} onRequestPart={setRequestTarget} />}
              {activeTab === 'search' && <FindPartsPage currentFactoryId={user.factoryId} onRequestPart={setRequestTarget} />}
              {activeTab === 'map' && <SuppliersMapPage currentFactoryId={user.factoryId} factories={factories} inventory={inventory} onViewSupplierInventory={handleViewSupplierInventory} />}
              {activeTab === 'requests' && <RequestsPage requests={requests} onUpdateRequestStatus={handleUpdateRequestStatus} />}
              {activeTab === 'analytics' && <AnalyticsPage />}
            </>
          )}
        </main>
        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 py-3 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>PartBridge AI · Auto Nagar, Visakhapatnam (Leaflet + OpenStreetMap + Offline Python Matcher)</span>
          <span>Simulated supplier data &amp; illustrative estimates labeled explicitly.</span>
        </footer>
      </div>
      <AddPartModal isOpen={addPartOpen} currentFactory={currentFactory} onClose={() => setAddPartOpen(false)} onAddPart={handleAddPart} />
      <RequestModal target={requestTarget} onClose={() => setRequestTarget(null)} onConfirmRequest={handleConfirmRequest} />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}