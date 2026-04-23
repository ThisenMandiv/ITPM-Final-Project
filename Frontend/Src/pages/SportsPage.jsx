import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getEvents, createEvent, updateEvent } from '../api/events'
import { getSportsItems, createSportsItem, updateSportsItem, deleteSportsItem } from '../api/sportsItems'
import EventCard from '../components/EventCard'
import MerchandiseCard from '../components/MerchandiseCard'
import Modal from '../components/Modal'
import EventDetail from '../components/EventDetail'
import EventForm from '../components/EventForm'
import SportsItemForm from '../components/SportsItemForm'
import CartDrawer from '../components/CartDrawer'
import { useToast } from '../context/ToastContext'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { applyLocalRegistrationCounts, isUserRegisteredForEvent, readRegistrations } from '../utils/registrations'
import './SportsPage.css'

const MERCH_FILTERS = ['All', 'New', 'Like New', 'Used']
const REQUEST_NOTIFICATIONS_KEY = 'student_market_request_notifications'
const ADMIN_NOTIFICATIONS_KEY = 'student_market_admin_notifications'
const FOCUS_SPORTS_ITEM_KEY = 'student_market_focus_sports_item_id'
const MERCH_CACHE_KEY = 'student_market_merch_cache_v2'
const MERCH_CACHE_TTL_MS = 2 * 60 * 1000
const FALLBACK_ITEM_IMAGE = 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=400&q=80'
const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest' },
  { value: 'az', label: 'A-Z' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
]

function readRequestNotifications() {
  try {
    const raw = localStorage.getItem(REQUEST_NOTIFICATIONS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function saveRequestNotifications(map) {
  localStorage.setItem(REQUEST_NOTIFICATIONS_KEY, JSON.stringify(map))
}

function readAdminNotifications() {
  try {
    const raw = localStorage.getItem(ADMIN_NOTIFICATIONS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function saveAdminNotifications(map) {
  localStorage.setItem(ADMIN_NOTIFICATIONS_KEY, JSON.stringify(map))
}

function readMerchCache() {
  try {
    const raw = localStorage.getItem(MERCH_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) return null
    if (typeof parsed.cachedAt !== 'number') return null
    if (Date.now() - parsed.cachedAt > MERCH_CACHE_TTL_MS) return null
    return parsed.items
  } catch {
    return null
  }
}

function saveMerchCache(items) {
  localStorage.setItem(MERCH_CACHE_KEY, JSON.stringify({ items, cachedAt: Date.now() }))
}

export default function SportsPage({ onNavigate }) {
  const location = useLocation()
  const navigate = useNavigate()
  const toast = useToast()
  const { isAdmin, isStudent, user } = useAuth()
  const { pendingCartAdds, clearPendingCartAdds } = useCart()
  const [tab, setTab]               = useState('events')
  const [events, setEvents]         = useState([])
  const [loading, setLoading]       = useState(true)
  const [selected, setSelected]     = useState(null)
  const [editingSportsEvent, setEditingSportsEvent] = useState(null)
  const [showForm, setShowForm]     = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showCart, setShowCart]     = useState(false)
  const [search, setSearch]         = useState('')
  const [condFilter, setCondFilter] = useState('All')
  const [merchandise, setMerchandise] = useState([])
  const [myMerchRequests, setMyMerchRequests] = useState([])
  const [selectedMerchItem, setSelectedMerchItem] = useState(null)
  const [editingMerchItem, setEditingMerchItem] = useState(null)
  const [deletingMerchItem, setDeletingMerchItem] = useState(null)
  const [merchLoading, setMerchLoading] = useState(false)
  const [myMerchLoading, setMyMerchLoading] = useState(false)
  const [merchSubmitting, setMerchSubmitting] = useState(false)
  const [merchEditing, setMerchEditing] = useState(false)
  const [merchDeleting, setMerchDeleting] = useState(false)
  const [showMerchForm, setShowMerchForm] = useState(false)
  const [eventSortBy, setEventSortBy] = useState('az')
  const [merchSortBy, setMerchSortBy] = useState('az')

  const fetchSportsEvents = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getEvents({ category: 'Sports', limit: 50, status: 'published' })
      const now = new Date()
      const activeSportsEvents = (res.data.data || []).filter(event => {
        const endDate = new Date(event.endDate)
        return endDate >= now
      })
      const registrations = readRegistrations()
      setEvents(applyLocalRegistrationCounts(activeSportsEvents, registrations))
    } catch {
      setEvents([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchSportsEvents() }, [fetchSportsEvents])

  const fetchSportsItems = useCallback(async () => {
    const isDefaultQuery = !search.trim() && condFilter === 'All'
    const cachedItems = isDefaultQuery ? readMerchCache() : null

    if (cachedItems) {
      setMerchandise(cachedItems)
      setMerchLoading(false)
    } else {
      setMerchLoading(true)
    }

    try {
      const params = { limit: 12, status: 'published' }
      if (search.trim()) params.search = search.trim()
      if (condFilter !== 'All') params.condition = condFilter
      const res = await getSportsItems(params)
      const items = res.data.data || []
      setMerchandise(items)
      if (isDefaultQuery) saveMerchCache(items)
    } catch {
      setMerchandise([])
    } finally {
      setMerchLoading(false)
    }
  }, [search, condFilter])

  const fetchMyMerchRequests = useCallback(async () => {
    if (!isStudent || !user?.username) {
      setMyMerchRequests([])
      return
    }

    setMyMerchLoading(true)
    try {
      const res = await getSportsItems({
        submittedBy: user.username,
        statuses: 'pending,published,rejected',
        sortBy: 'updatedAt',
        order: 'desc',
        limit: 20,
      })
      setMyMerchRequests(res.data.data || [])
    } catch {
      setMyMerchRequests([])
    } finally {
      setMyMerchLoading(false)
    }
  }, [isStudent, user?.username])

  useEffect(() => {
    if (tab === 'merch') {
      fetchSportsItems()
    }
  }, [tab, fetchSportsItems])

  useEffect(() => {
    const queryTab = new URLSearchParams(location.search).get('tab')
    if (queryTab === 'merch') {
      setTab('merch')
    }
  }, [location.search])

  useEffect(() => {
    if (tab === 'merch') {
      fetchMyMerchRequests()
    }
  }, [tab, fetchMyMerchRequests])

  useEffect(() => {
    if (tab !== 'merch' || merchandise.length === 0) return

    const focusItemId = sessionStorage.getItem(FOCUS_SPORTS_ITEM_KEY)
    if (!focusItemId) return

    const focusedItem = merchandise.find((item) => item._id === focusItemId)
    if (focusedItem) {
      setSelectedMerchItem(focusedItem)
      sessionStorage.removeItem(FOCUS_SPORTS_ITEM_KEY)
    }
  }, [tab, merchandise])

  const handleCreateSportsEvent = async (data) => {
    setSubmitting(true)
    try {
      const payload = isStudent
        ? { ...data, category: 'Sports', status: 'pending', submittedBy: user?.username }
        : { ...data, category: 'Sports', status: 'published' }

      await createEvent(payload)
      toast(isStudent ? 'Sports event request submitted for admin approval' : 'Sports event created!', 'success')
      setShowForm(false)
      fetchSportsEvents()
      window.dispatchEvent(new Event('student-notifications-refresh'))
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to create event', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleMerchSubmit = async (payload) => {
    setMerchSubmitting(true)
    let localRequestNotificationId = null
    const ownerKey = user?.username?.trim().toLowerCase()

    if (isStudent) {
      toast('Submitting sports item request for approval...', 'info')

      if (ownerKey) {
        localRequestNotificationId = `sports-item-request-${Date.now()}`
        const map = readRequestNotifications()
        const items = Array.isArray(map[ownerKey]) ? map[ownerKey] : []
        const requestNotification = {
          id: localRequestNotificationId,
          type: 'request',
          entityType: 'sports-item',
          eventId: null,
          itemId: null,
          title: `Sports item request submitted: ${payload.name}`,
          message: 'Your sports item form is submitted for approval.',
          createdAt: new Date().toISOString(),
        }
        map[ownerKey] = [requestNotification, ...items].slice(0, 30)
        saveRequestNotifications(map)
        window.dispatchEvent(new Event('student-notifications-refresh'))
      }
    }

    try {
      const res = await createSportsItem({
        ...payload,
        status: isStudent ? 'pending' : 'published',
        submittedBy: isStudent ? user?.username : undefined,
      })

      if (isStudent && ownerKey && localRequestNotificationId) {
        const createdItem = res?.data?.data
        const map = readRequestNotifications()
        const items = Array.isArray(map[ownerKey]) ? map[ownerKey] : []
        map[ownerKey] = items.map((item) => {
          if (item.id !== localRequestNotificationId) return item
          return {
            ...item,
            id: `sports-item-request-${createdItem?._id || Date.now()}`,
            itemId: createdItem?._id || null,
            title: `Sports item request submitted: ${createdItem?.name || payload.name}`,
          }
        })
        saveRequestNotifications(map)
      }

      toast(isStudent ? 'Sports item request submitted for admin approval' : 'Sports item added successfully!', 'success')
      setShowMerchForm(false)
      fetchSportsItems()
      fetchMyMerchRequests()
      window.dispatchEvent(new Event('student-notifications-refresh'))
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to add sports item', 'error')
    } finally {
      setMerchSubmitting(false)
    }
  }

  const handleInvalidMerchSubmit = () => {
    toast('Please complete required fields including item picture', 'error')
  }

  const handleEditMerchItem = async (data) => {
    if (!editingMerchItem?._id) return
    setMerchEditing(true)
    try {
      await updateSportsItem(editingMerchItem._id, data)
      toast('Sports item updated successfully!', 'success')
      setEditingMerchItem(null)
      setSelectedMerchItem(null)
      fetchSportsItems()
      fetchMyMerchRequests()
    } catch (err) {
      toast(err.response?.data?.message || 'Update failed', 'error')
    } finally {
      setMerchEditing(false)
    }
  }

  const handleDeleteMerchItem = async () => {
    if (!deletingMerchItem?._id) return
    setMerchDeleting(true)
    try {
      await deleteSportsItem(deletingMerchItem._id)
      toast('Sports item deleted', 'info')
      setDeletingMerchItem(null)
      setSelectedMerchItem(null)
      fetchSportsItems()
      fetchMyMerchRequests()
    } catch {
      toast('Delete failed', 'error')
    } finally {
      setMerchDeleting(false)
    }
  }

  const handleRegister = (event) => {
    setSelected(null)
    navigate(`/events/register/${event._id}`)
  }

  const handleOpenEditSportsEvent = (event) => {
    if (!event) return
    setSelected(null)
    setEditingSportsEvent(event)
  }

  const handleRequestSportsEventEdit = (event) => {
    const studentKey = user?.username?.trim().toLowerCase()
    if (!isStudent || !studentKey || !event?._id) {
      toast('Unable to send edit request', 'error')
      return
    }

    const ownerKey = (event.submittedBy || '').trim().toLowerCase()
    if (!ownerKey || ownerKey !== studentKey) {
      toast('You can request edits only for your own published posts', 'info')
      return
    }

    const details = window.prompt('Enter the new details you want admin to update for this event:')
    if (!details || !details.trim()) return

    const adminKey = 'admin'
    const adminMap = readAdminNotifications()
    const existing = Array.isArray(adminMap[adminKey]) ? adminMap[adminKey] : []
    const requestItem = {
      id: `event-edit-request-${event._id}-${Date.now()}`,
      type: 'event-edit-request',
      eventId: event._id,
      eventName: event.title,
      studentName: user.username,
      message: details.trim(),
      createdAt: new Date().toISOString(),
    }

    adminMap[adminKey] = [requestItem, ...existing].slice(0, 30)
    saveAdminNotifications(adminMap)
    window.dispatchEvent(new Event('admin-notifications-refresh'))
    toast('Edit request sent to admin', 'success')
  }

  const handleEditSportsEvent = async (data) => {
    if (!editingSportsEvent?._id) return
    setSubmitting(true)
    try {
      await updateEvent(editingSportsEvent._id, data)
      toast('Sports event updated successfully!', 'success')
      setEditingSportsEvent(null)
      fetchSportsEvents()
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to update sports event', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const sortByNameAndPrice = useCallback((items, sortType, nameKey, dateKeys = [], useStartDate = false) => {
    const list = [...items]

    if (sortType === 'latest') {
      if (useStartDate) {
        const now = new Date()
        const currentMonth = now.getMonth()
        const currentYear = now.getFullYear()
        const monthStart = new Date(currentYear, currentMonth, 1)
        
        const thisMonthAndBeyond = list.filter(item => {
          const itemDate = new Date(item.startDate || item.createdAt)
          return itemDate >= monthStart
        })
        
        return thisMonthAndBeyond.sort((a, b) => {
          const aTime = new Date(a.startDate || a.createdAt).getTime()
          const bTime = new Date(b.startDate || b.createdAt).getTime()
          return aTime - bTime
        })
      } else {
        return list.sort((a, b) => {
          const aTime = new Date(dateKeys.map((key) => a[key]).find(Boolean) || 0).getTime()
          const bTime = new Date(dateKeys.map((key) => b[key]).find(Boolean) || 0).getTime()
          return bTime - aTime
        })
      }
    }

    if (sortType === 'price-asc') {
      return list.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0))
    }

    if (sortType === 'price-desc') {
      return list.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0))
    }

    return list.sort((a, b) => (a[nameKey] || '').localeCompare(b[nameKey] || ''))
  }, [])

  const sortedEvents = useMemo(() => {
    return sortByNameAndPrice(events, eventSortBy, 'title', ['createdAt', 'updatedAt', 'startDate'], true)
  }, [events, eventSortBy, sortByNameAndPrice])

  const sortedMerchandise = useMemo(() => {
    return sortByNameAndPrice(merchandise, merchSortBy, 'name', ['createdAt', 'updatedAt'])
  }, [merchandise, merchSortBy, sortByNameAndPrice])

  const sortedMyMerchRequests = useMemo(() => {
    return sortByNameAndPrice(myMerchRequests, merchSortBy, 'name', ['createdAt', 'updatedAt'])
  }, [myMerchRequests, merchSortBy, sortByNameAndPrice])

  const isSelectedEventRegistered = Boolean(
    selected?._id && isUserRegisteredForEvent(selected._id, user?.username, readRegistrations())
  )

  const handleOpenCart = () => {
    if (isAdmin) return
    clearPendingCartAdds()
    setShowCart(true)
  }

  useEffect(() => {
    if (isAdmin && showCart) {
      setShowCart(false)
    }
  }, [isAdmin, showCart])

  return (
    <div className="sports-page">
      {/* Hero */}
      <div className="sports-hero">
        <div className="container">
          <div className="sports-hero-content">
            <div>
              <h1 className="sports-hero-title">🏆 Sports Hub</h1>
              <p className="sports-hero-sub">Events, tournaments, and gear marketplace — all in one place</p>
            </div>
            <div className="sports-hero-right">
              <div className="sports-tabs">
                <button className={`sports-tab ${tab === 'events' ? 'active' : ''}`} onClick={() => setTab('events')}>
                  📅 Events
                </button>
                <button className={`sports-tab ${tab === 'merch' ? 'active' : ''}`} onClick={() => setTab('merch')}>
                  🛍 Merchandise
                </button>
              </div>
              {tab === 'merch' && !isAdmin && (
                <button className="cart-btn" onClick={handleOpenCart}>
                  🛒 Cart {pendingCartAdds > 0 && <span className="cart-count">{pendingCartAdds}</span>}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container sports-content">
        {/* ── EVENTS TAB ── */}
        {tab === 'events' && (
          <>
            <div className="sports-section-header">
              <div>
                <h2>Sports Events</h2>
                <p>Matches, tournaments, practice sessions and more</p>
              </div>
              <div className="sports-header-actions">
                <label className="sort-control">
                  <span>Sort</span>
                  <select value={eventSortBy} onChange={(e) => setEventSortBy(e.target.value)}>
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                {(isAdmin || isStudent) && (
                  <button className="btn-add-event" onClick={() => setShowForm(true)}>
                    {isStudent ? '+ Submit Sports Event' : '+ Add Sports Event'}
                  </button>
                )}
              </div>
            </div>
            {loading ? (
              <div className="events-grid">
                {[...Array(4)].map((_, i) => <div key={i} className="skeleton-card" />)}
              </div>
            ) : sortedEvents.length === 0 ? (
              <div className="sports-empty">
                <div className="empty-icon">🏅</div>
                <h3>No sports events right now</h3>
                <p>Check back soon or add a sports event from the Events page.</p>
              </div>
            ) : (
              <div className="events-grid">
                {sortedEvents.map(e => (
                  <EventCard key={e._id} event={e} onClick={setSelected} />
                ))}
              </div>
            )}
          </>
        )}

        {/* ── MERCHANDISE TAB ── */}
        {tab === 'merch' && (
          <>
            <div className="sports-section-header">
              <div>
                <h2>Sports Marketplace</h2>
                <p>Buy and sell sports gear, jerseys, equipment and more</p>
              </div>
              {(isAdmin || isStudent) && (
                <button className="btn-add-event" onClick={() => setShowMerchForm(true)}>
                  {isStudent ? '+ Submit Item' : '+ Add Item'}
                </button>
              )}
            </div>

            <div className="merch-toolbar">
              <div className="hero-search merch-search">
                <span className="search-icon">🔍</span>
                <input
                  className="search-input"
                  placeholder="Search items, sellers..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                {search && <button className="search-clear" onClick={() => setSearch('')}>✕</button>}
              </div>
              <div className="cond-filters">
                {MERCH_FILTERS.map(f => (
                  <button key={f} className={`filter-btn ${condFilter === f ? 'active' : ''}`} onClick={() => setCondFilter(f)}>{f}</button>
                ))}
              </div>
              <label className="sort-control">
                <span>Sort</span>
                <select value={merchSortBy} onChange={(e) => setMerchSortBy(e.target.value)}>
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
            </div>

            {merchLoading ? (
              <div className="events-grid">
                {[...Array(4)].map((_, i) => <div key={i} className="skeleton-card" />)}
              </div>
            ) : sortedMerchandise.length === 0 ? (
              <div className="sports-empty">
                <div className="empty-icon">🛒</div>
                <h3>No items found</h3>
                <p>Try adjusting your search or filters.</p>
              </div>
            ) : (
              <div className="merch-grid">
                {sortedMerchandise.map(item => (
                  <MerchandiseCard
                    key={item._id || item.id}
                    item={item}
                    onViewDetails={() => setSelectedMerchItem(item)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Event Detail Modal */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Event Details" size="lg">
        <EventDetail
          event={selected}
          showRegister={isStudent && !isSelectedEventRegistered}
          isRegistered={isSelectedEventRegistered}
          onRegister={handleRegister}
          isAdminView={isAdmin}
          onEdit={handleOpenEditSportsEvent}
          showEditRequest={isStudent && selected?.status === 'published' && selected?.submittedBy?.trim()?.toLowerCase() === user?.username?.trim()?.toLowerCase()}
          onRequestEdit={handleRequestSportsEventEdit}
        />
      </Modal>

      <Modal isOpen={!!editingSportsEvent} onClose={() => setEditingSportsEvent(null)} title="Edit Sports Event" size="lg">
        <EventForm
          initial={editingSportsEvent}
          defaultCategory="Sports"
          onSubmit={handleEditSportsEvent}
          onCancel={() => setEditingSportsEvent(null)}
          loading={submitting}
          submitLabel="Save Changes"
        />
      </Modal>

      {/* Add Sports Event Modal */}
      {(isAdmin || isStudent) && (
        <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={isStudent ? 'Submit Sports Event Request' : 'Add Sports Event'} size="lg">
          <EventForm
            defaultCategory="Sports"
            onSubmit={handleCreateSportsEvent}
            onCancel={() => setShowForm(false)}
            loading={submitting}
          />
        </Modal>
      )}

      {/* Cart Drawer */}
      {!isAdmin && (
        <CartDrawer
          isOpen={showCart}
          onClose={() => setShowCart(false)}
          onNavigate={onNavigate}
        />
      )}

      {/* Add Merchandise Modal */}
      {(isAdmin || isStudent) && (
        <Modal isOpen={showMerchForm} onClose={() => setShowMerchForm(false)} title={isStudent ? 'Submit Sports Item Request' : 'Add Sports Item'} size="lg">
          <SportsItemForm
            onSubmit={handleMerchSubmit}
            onCancel={() => setShowMerchForm(false)}
            loading={merchSubmitting}
            submitLabel={isStudent ? 'Submit Item Request' : 'Add Item'}
            onInvalidSubmit={handleInvalidMerchSubmit}
          />
        </Modal>
      )}

      <Modal isOpen={!!selectedMerchItem} onClose={() => setSelectedMerchItem(null)} title="Sports Item Details" size="lg">
        {selectedMerchItem && (
          <div className="manage-item-poster">
            <img src={selectedMerchItem.image || FALLBACK_ITEM_IMAGE} alt={selectedMerchItem.name} className="manage-item-image" />
            <div className="manage-item-content">
              <div className="manage-item-head">
                <h3>{selectedMerchItem.name}</h3>
                <span className={`submission-status ${selectedMerchItem.status || 'published'}`}>{selectedMerchItem.status || 'published'}</span>
              </div>
              <p className="manage-item-desc">{selectedMerchItem.description}</p>
              <div className="manage-item-grid">
                <div><span>Price</span><strong>LKR {selectedMerchItem.price}</strong></div>
                <div><span>Condition</span><strong>{selectedMerchItem.condition}</strong></div>
                <div><span>Seller</span><strong>{selectedMerchItem.seller}</strong></div>
                <div><span>Location</span><strong>{selectedMerchItem.location}</strong></div>
              </div>
            </div>
            {isAdmin && (
              <div className="manage-detail-actions">
                <button className="action-edit" onClick={() => setEditingMerchItem(selectedMerchItem)}>✏️ Edit</button>
                <button className="action-delete" onClick={() => setDeletingMerchItem(selectedMerchItem)}>🗑 Delete</button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal isOpen={!!editingMerchItem} onClose={() => setEditingMerchItem(null)} title="Edit Sports Item" size="lg">
        <SportsItemForm
          initial={editingMerchItem}
          onSubmit={handleEditMerchItem}
          onCancel={() => setEditingMerchItem(null)}
          loading={merchEditing}
          submitLabel="Save Changes"
        />
      </Modal>

      <Modal isOpen={!!deletingMerchItem} onClose={() => setDeletingMerchItem(null)} title="Delete Sports Item" size="sm">
        <div className="confirm-body">
          <div className="confirm-icon">⚠️</div>
          <p>Are you sure you want to delete <strong>"{deletingMerchItem?.name}"</strong>? This cannot be undone.</p>
          <div className="confirm-actions">
            <button className="btn-cancel-sm" onClick={() => setDeletingMerchItem(null)}>Cancel</button>
            <button className="btn-danger" onClick={handleDeleteMerchItem} disabled={merchDeleting}>
              {merchDeleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}




