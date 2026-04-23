import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { getEvents, updateEvent, deleteEvent } from '../api/events'
import { getSportsItems, getSportsItemById, updateSportsItem, deleteSportsItem } from '../api/sportsItems'
import Modal from '../components/Modal'
import EventForm from '../components/EventForm'
import EventDetail from '../components/EventDetail'
import SportsItemForm from '../components/SportsItemForm'
import { useToast } from '../context/ToastContext'
import './ManagePage.css'

const FOCUS_SPORTS_ITEM_KEY = 'student_market_focus_sports_item_id'
const FALLBACK_ITEM_IMAGE = 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=400&q=80'
const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest' },
  { value: 'az', label: 'A-Z' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
]

export default function ManagePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [events, setEvents]         = useState([])
  const [sportsItems, setSportsItems] = useState([])
  const [loading, setLoading]       = useState(true)
  const [sportsLoading, setSportsLoading] = useState(true)
  const [editing, setEditing]       = useState(null)
  const [deleting, setDeleting]     = useState(null)
  const [deletingSportsItem, setDeletingSportsItem] = useState(null)
  const [editingSportsItem, setEditingSportsItem] = useState(null)
  const [viewing, setViewing]       = useState(null)
  const [viewingSportsItem, setViewingSportsItem] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [sportsSubmitting, setSportsSubmitting] = useState(false)
  const [approving, setApproving]   = useState(false)
  const [eventSortBy, setEventSortBy] = useState('az')
  const [sportsSortBy, setSportsSortBy] = useState('az')

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getEvents({ limit: 100 })
      setEvents(res.data.data || [])
    } catch {
      toast('Failed to load events', 'error')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchSportsItemsForManage = useCallback(async () => {
    setSportsLoading(true)
    try {
      const res = await getSportsItems({
        limit: 100,
        statuses: 'pending,published,rejected',
        includeImage: 'false',
      })
      setSportsItems(res.data.data || [])
    } catch {
      toast('Failed to load sports items', 'error')
    } finally {
      setSportsLoading(false)
    }
  }, [toast])

  const handleViewSportsItem = async (item) => {
    if (!item?._id) {
      setViewingSportsItem(item)
      return
    }

    try {
      const res = await getSportsItemById(item._id)
      setViewingSportsItem(res.data?.data || item)
    } catch {
      setViewingSportsItem(item)
    }
  }

  useEffect(() => {
    fetchEvents()
    fetchSportsItemsForManage()
  }, [fetchEvents, fetchSportsItemsForManage])

  const handleUpdate = async (data) => {
    setSubmitting(true)
    try {
      await updateEvent(editing._id, data)
      toast('Event updated successfully!', 'success')
      setEditing(null)
      fetchEvents()
    } catch (err) {
      toast(err.response?.data?.message || 'Update failed', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    try {
      await deleteEvent(deleting._id)
      toast('Event deleted', 'info')
      setDeleting(null)
      fetchEvents()
    } catch {
      toast('Delete failed', 'error')
    }
  }

  const handleDeleteSportsItem = async () => {
    if (!deletingSportsItem) return
    try {
      await deleteSportsItem(deletingSportsItem._id)
      toast('Sports item deleted', 'info')
      setDeletingSportsItem(null)
      fetchSportsItemsForManage()
    } catch {
      toast('Delete failed', 'error')
    }
  }

  const handleUpdateSportsItem = async (data) => {
    if (!editingSportsItem?._id) return
    setSportsSubmitting(true)
    try {
      await updateSportsItem(editingSportsItem._id, data)
      toast('Sports item updated successfully!', 'success')
      setEditingSportsItem(null)
      fetchSportsItemsForManage()
    } catch (err) {
      toast(err.response?.data?.message || 'Update failed', 'error')
    } finally {
      setSportsSubmitting(false)
    }
  }

  const handleApprove = async (eventId) => {
    setApproving(true)
    try {
      await updateEvent(eventId, {
        status: 'published',
        reviewMessage: 'Approved by admin',
      })
      toast('Event approved and published', 'success')
      setViewing(null)
      fetchEvents()
    } catch (err) {
      toast(err.response?.data?.message || 'Approval failed', 'error')
    } finally {
      setApproving(false)
    }
  }

  const handleDeclineFromDetail = async () => {
    if (!viewing) return
    const reason = window.prompt('Enter reason for decline (shown to student):', 'Details are incomplete')
    if (!reason || !reason.trim()) return

    setApproving(true)
    try {
      await updateEvent(viewing._id, {
        status: 'rejected',
        reviewMessage: reason.trim(),
      })
      toast('Event declined', 'info')
      setViewing(null)
      fetchEvents()
    } catch (err) {
      toast(err.response?.data?.message || 'Decline failed', 'error')
    } finally {
      setApproving(false)
    }
  }

  const handleApproveSportsItem = async (itemId) => {
    setApproving(true)
    try {
      await updateSportsItem(itemId, {
        status: 'published',
        reviewMessage: 'Approved by admin',
      })
      toast('Sports item approved and published', 'success')
      setViewingSportsItem(null)
      fetchSportsItemsForManage()
    } catch (err) {
      toast(err.response?.data?.message || 'Approval failed', 'error')
    } finally {
      setApproving(false)
    }
  }

  const handleDeclineSportsItem = async (itemId) => {
    const reason = window.prompt('Enter reason for decline (shown to student):', 'Details are incomplete')
    if (!reason || !reason.trim()) return

    setApproving(true)
    try {
      await updateSportsItem(itemId, {
        status: 'rejected',
        reviewMessage: reason.trim(),
      })
      toast('Sports item declined', 'info')
      setViewingSportsItem(null)
      fetchSportsItemsForManage()
    } catch (err) {
      toast(err.response?.data?.message || 'Decline failed', 'error')
    } finally {
      setApproving(false)
    }
  }

  const statusColor = { published: 'green', draft: 'yellow', pending: 'yellow', rejected: 'red', cancelled: 'red', completed: 'blue' }

  const handleOpenPublishedSportsFeed = (itemId) => {
    if (!itemId) return
    sessionStorage.setItem(FOCUS_SPORTS_ITEM_KEY, itemId)
    navigate('/sports?tab=merch')
  }

  const handleOpenPublishedEventFeed = (eventId) => {
    if (!eventId) return
    navigate(`/events/${eventId}`)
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

  const sortedSportsItems = useMemo(() => {
    return sortByNameAndPrice(sportsItems, sportsSortBy, 'name', ['createdAt', 'updatedAt'])
  }, [sportsItems, sportsSortBy, sortByNameAndPrice])

  return (
    <div className="manage-page">
      <div className="container">
        <div className="manage-header">
          <div>
            <h1 className="manage-title">Manage Events</h1>
            <p className="manage-sub">Edit, delete and track all your submitted events</p>
          </div>
          <div className="manage-stats">
            <div className="stat-pill">{events.length} Total</div>
            <div className="stat-pill green">{events.filter(e => e.status === 'published').length} Published</div>
            <div className="stat-pill yellow">{events.filter(e => e.status === 'pending').length} Pending</div>
          </div>
        </div>

        {loading ? (
          <div className="manage-loading">Loading events...</div>
        ) : sortedEvents.length === 0 ? (
          <div className="manage-empty">
            <div className="empty-icon">📋</div>
            <h3>No events yet</h3>
            <p>Go to the Events page to create your first event.</p>
          </div>
        ) : (
          <>
            <div className="manage-toolbar">
              <label className="sort-control">
                <span>Sort Events</span>
                <select value={eventSortBy} onChange={(e) => setEventSortBy(e.target.value)}>
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="manage-table-wrap">
            <table className="manage-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Venue</th>
                  <th>Status</th>
                  <th>Capacity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedEvents.map(e => (
                  <tr key={e._id}>
                    <td>
                      <div className="table-event-name-link" onClick={() => setViewing(e)}>
                        {e.title}
                      </div>
                      <div className="table-event-org">by {e.organizerName}</div>
                      {e.submittedBy && <div className="table-event-org">student: {e.submittedBy}</div>}
                      {e.status === 'rejected' && e.reviewMessage && <div className="table-event-org">reason: {e.reviewMessage}</div>}
                    </td>
                    <td><span className="table-badge">{e.category}</span></td>
                    <td className="table-date">
                      {new Date(e.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="table-venue">{e.location?.venue || '—'}</td>
                    <td>
                      <span className={`status-dot ${statusColor[e.status] || 'grey'}`}>{e.status}</span>
                    </td>
                    <td className="table-cap">{e.registeredCount}/{e.capacity}</td>
                    <td>
                      <div className="table-actions">
                        {e.status === 'pending' && (
                          <>
                            <button className="action-edit" onClick={() => handleApprove(e._id)} disabled={approving}>✅ Approve</button>
                            <button className="action-delete" onClick={() => setViewing(e)}>👁 View</button>
                          </>
                        )}
                        <button className="action-edit" onClick={() => setEditing(e)}>✏️ Edit</button>
                        <button className="action-delete" onClick={() => setDeleting(e)}>🗑 Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}

        <div className="manage-section-head">
          <h2 className="manage-section-title">Manage Sports Items</h2>
          <p className="manage-sub">Approve student item submissions before showing in Sports Marketplace</p>
        </div>

        {sportsLoading ? (
          <div className="manage-loading">Loading sports items...</div>
        ) : sortedSportsItems.length === 0 ? (
          <div className="manage-empty compact">
            <h3>No sports items yet</h3>
          </div>
        ) : (
          <>
            <div className="manage-toolbar">
              <label className="sort-control">
                <span>Sort Items</span>
                <select value={sportsSortBy} onChange={(e) => setSportsSortBy(e.target.value)}>
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="manage-table-wrap">
            <table className="manage-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Condition</th>
                  <th>Price</th>
                  <th>Seller</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedSportsItems.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <div className="table-event-name-link" onClick={() => handleViewSportsItem(item)}>
                        {item.name}
                      </div>
                      <div className="table-event-org">{item.location}</div>
                      {item.submittedBy && <div className="table-event-org">student: {item.submittedBy}</div>}
                      {item.status === 'rejected' && item.reviewMessage && <div className="table-event-org">reason: {item.reviewMessage}</div>}
                    </td>
                    <td><span className="table-badge">{item.condition}</span></td>
                    <td className="table-date">LKR {item.price}</td>
                    <td className="table-venue">{item.seller}</td>
                    <td>
                      <span className={`status-dot ${statusColor[item.status] || 'grey'}`}>{item.status}</span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button className="action-delete" onClick={() => handleViewSportsItem(item)}>👁 View</button>
                        <button className="action-edit" onClick={() => setEditingSportsItem(item)}>✏️ Edit</button>
                        <button className="action-delete" onClick={() => setDeletingSportsItem(item)}>🗑 Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>

      {/* Edit Modal */}
      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title="Edit Event" size="lg">
        <EventForm initial={editing} onSubmit={handleUpdate} onCancel={() => setEditing(null)} loading={submitting} />
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal isOpen={!!deleting} onClose={() => setDeleting(null)} title="Delete Event" size="sm">
        <div className="confirm-body">
          <div className="confirm-icon">⚠️</div>
          <p>Are you sure you want to delete <strong>"{deleting?.title}"</strong>? This cannot be undone.</p>
          <div className="confirm-actions">
            <button className="btn-cancel-sm" onClick={() => setDeleting(null)}>Cancel</button>
            <button className="btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!deletingSportsItem} onClose={() => setDeletingSportsItem(null)} title="Delete Sports Item" size="sm">
        <div className="confirm-body">
          <div className="confirm-icon">⚠️</div>
          <p>Are you sure you want to delete <strong>"{deletingSportsItem?.name}"</strong>? This cannot be undone.</p>
          <div className="confirm-actions">
            <button className="btn-cancel-sm" onClick={() => setDeletingSportsItem(null)}>Cancel</button>
            <button className="btn-danger" onClick={handleDeleteSportsItem}>Delete</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!editingSportsItem} onClose={() => setEditingSportsItem(null)} title="Edit Sports Item" size="lg">
        <SportsItemForm
          initial={editingSportsItem}
          onSubmit={handleUpdateSportsItem}
          onCancel={() => setEditingSportsItem(null)}
          loading={sportsSubmitting}
          submitLabel="Save Changes"
        />
      </Modal>

      {/* View Request Modal */}
      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title="Review Event Request" size="lg">
        {viewing && (
          <div className="manage-detail-view">
            <EventDetail event={viewing} showRegister={false} />
            {viewing.status === 'pending' && (
              <div className="manage-detail-actions">
                <button className="manage-btn-decline" onClick={handleDeclineFromDetail} disabled={approving}>
                  ❌ Decline
                </button>
                <button className="manage-btn-approve" onClick={() => handleApprove(viewing._id)} disabled={approving}>
                  ✅ Approve & Publish
                </button>
              </div>
            )}
            {viewing.status === 'published' && (
              <div className="manage-detail-actions">
                <button className="action-edit" onClick={() => handleOpenPublishedEventFeed(viewing._id)}>
                  🔗 Open in Event Feed
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* View Sports Item Request Modal */}
      <Modal isOpen={!!viewingSportsItem} onClose={() => setViewingSportsItem(null)} title="Review Sports Item Request" size="lg">
        {viewingSportsItem && (
          <div className="manage-item-poster">
            <img src={viewingSportsItem.image || FALLBACK_ITEM_IMAGE} alt={viewingSportsItem.name} className="manage-item-image" />
            <div className="manage-item-content">
              <div className="manage-item-head">
                <h3>{viewingSportsItem.name}</h3>
                <span className={`status-dot ${statusColor[viewingSportsItem.status] || 'grey'}`}>{viewingSportsItem.status}</span>
              </div>
              <p className="manage-item-desc">{viewingSportsItem.description}</p>
              <div className="manage-item-grid">
                <div><span>Price</span><strong>LKR {viewingSportsItem.price}</strong></div>
                <div><span>Condition</span><strong>{viewingSportsItem.condition}</strong></div>
                <div><span>Seller</span><strong>{viewingSportsItem.seller}</strong></div>
                <div><span>Location</span><strong>{viewingSportsItem.location}</strong></div>
              </div>
              {viewingSportsItem.reviewMessage && viewingSportsItem.status === 'rejected' && (
                <div className="manage-item-reason">Decline reason: {viewingSportsItem.reviewMessage}</div>
              )}
            </div>
            {viewingSportsItem.status === 'pending' && (
              <div className="manage-detail-actions">
                <button className="manage-btn-decline" onClick={() => handleDeclineSportsItem(viewingSportsItem._id)} disabled={approving}>
                  ❌ Decline
                </button>
                <button className="manage-btn-approve" onClick={() => handleApproveSportsItem(viewingSportsItem._id)} disabled={approving}>
                  ✅ Approve & Publish
                </button>
              </div>
            )}
            {viewingSportsItem.status === 'published' && (
              <div className="manage-detail-actions">
                <button className="action-edit" onClick={() => handleOpenPublishedSportsFeed(viewingSportsItem._id)}>
                  🔗 Open in Sports Feed
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
