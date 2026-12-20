import { useEffect, useState } from 'react'
import {
  CURRENT_FACTORY_ID,
  INITIAL_ACTIVITY,
  INITIAL_INVENTORY,
  INITIAL_REQUESTS,
  SIMULATED_FACTORIES,
  getFactoryById,
} from './data/simulatedData.js'
import Sidebar from './components/Sidebar.jsx'
import TopBar from './components/TopBar.jsx'
import AddPartModal from './components/AddPartModal.jsx'
import RequestModal from './components/RequestModal.jsx'
import Toast from './components/Toast.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import InventoryPage from './pages/InventoryPage.jsx'
import FindPartsPage from './pages/FindPartsPage.jsx'
import RequestsPage from './pages/RequestsPage.jsx'

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [inventory, setInventory] = useState(INITIAL_INVENTORY)
  const [requests, setRequests] = useState(INITIAL_REQUESTS)
  const [activity, setActivity] = useState(INITIAL_ACTIVITY)
  const [addPartOpen, setAddPartOpen] = useState(false)
  const [requestTarget, setRequestTarget] = useState(null)
  const [toast, setToast] = useState(null)

  const currentFactory = getFactoryById(CURRENT_FACTORY_ID)
  const incomingPendingCount = requests.filter(
    (r) => r.direction === 'incoming' && r.status === 'Pending',
  ).length

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  function showToast(title, message) {
    setToast({ title, message })
  }

  function formatTimestamp() {
    const now = new Date()
    const pad = (n) => String(n).padStart(2, '0')
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  }

  function handleAddPart(newPartData) {
    const newPart = {
      ...newPartData,
      id: `prt-${Date.now()}`,
    }
    const owner = getFactoryById(newPart.factoryId)
    setInventory((prev) => [newPart, ...prev])
    setActivity((prev) => [
      {
        id: `act-${Date.now()}`,
        type: 'inventory',
        message: `Added ${newPart.quantity}× ${newPart.partNumber} (${newPart.name}) under ${owner.name}.`,
        timestamp: 'Just now',
      },
      ...prev,
    ])
    setActiveTab('inventory')
    showToast('Spare part added', `${newPart.name} (${newPart.partNumber}) is now listed for this session.`)
  }

  function handleConfirmRequest({ part, factory, quantity, urgency, note }) {
    const nextNum = 2042 + requests.length
    const newRequest = {
      id: `REQ-${nextNum}`,
      direction: 'outgoing',
      partId: part.id,
      partName: part.name,
      partNumber: part.partNumber,
      counterpartyFactoryId: factory.id,
      counterpartyName: factory.name,
      quantity,
      urgency,
      status: 'Pending',
      note,
      createdAt: formatTimestamp(),
      isSimulated: true,
    }
    setRequests((prev) => [newRequest, ...prev])
    setActivity((prev) => [
      {
        id: `act-${Date.now()}`,
        type: 'request',
        message: `Sent ${urgency.toLowerCase()} request ${newRequest.id} to ${factory.name} for ${quantity}× ${part.partNumber}.`,
        timestamp: 'Just now',
      },
      ...prev,
    ])
    showToast('Request submitted', `${newRequest.id} sent to ${factory.name}. Track it in Requests.`)
  }

  function handleUpdateRequestStatus(requestId, nextStatus) {
    setRequests((prev) =>
      prev.map((req) => (req.id === requestId ? { ...req, status: nextStatus } : req)),
    )
    const target = requests.find((r) => r.id === requestId)
    setActivity((prev) => [
      {
        id: `act-${Date.now()}`,
        type: nextStatus.toLowerCase(),
        message: `${requestId} (${target?.partNumber || 'part'}) marked ${nextStatus}.`,
        timestamp: 'Just now',
      },
      ...prev,
    ])
    showToast('Request updated', `${requestId} status changed to ${nextStatus}.`)
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        incomingPendingCount={incomingPendingCount}
        currentFactory={currentFactory}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeTab={activeTab}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onOpenAddPart={() => setAddPartOpen(true)}
          onNavigateSearch={() => setActiveTab('search')}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardPage
              inventory={inventory}
              factories={SIMULATED_FACTORIES}
              requests={requests}
              activity={activity}
              onNavigate={setActiveTab}
              onOpenAddPart={() => setAddPartOpen(true)}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryPage
              inventory={inventory}
              onOpenAddPart={() => setAddPartOpen(true)}
              onRequestPart={setRequestTarget}
            />
          )}

          {activeTab === 'search' && (
            <FindPartsPage
              inventory={inventory}
              factories={SIMULATED_FACTORIES}
              onRequestPart={setRequestTarget}
            />
          )}

          {activeTab === 'requests' && (
            <RequestsPage
              requests={requests}
              onUpdateRequestStatus={handleUpdateRequestStatus}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 py-3 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            PartBridge AI · Phase 2 Frontend MVP (Auto Nagar, Visakhapatnam demo hub)
          </span>
          <span>
            Simulated data only — backend auth, DB persistence &amp; Python AI matching planned in
            Phases 3–5.
          </span>
        </footer>
      </div>

      <AddPartModal
        isOpen={addPartOpen}
        onClose={() => setAddPartOpen(false)}
        onAddPart={handleAddPart}
      />

      <RequestModal
        target={requestTarget}
        onClose={() => setRequestTarget(null)}
        onConfirmRequest={handleConfirmRequest}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}