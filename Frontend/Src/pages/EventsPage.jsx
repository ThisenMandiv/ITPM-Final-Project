import React, { useState, useEffect, useCallback } from 'react'
import { getEvents, createEvent, updateEvent, deleteEvent } from '../api/events'
import EventCard from '../components/EventCard'
import { useUserStore } from '../store/userStore'
import './EventsPage.css'

const CATEGORIES = ['All', 'Workshop', 'Seminar', 'Sports', 'Music', 'Meetup', 'Other']

export default function EventsPage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState(null)
  
  const { user, isAuthenticated } = useUserStore()
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin'

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    try {
      const params = { status: 'published', limit: 50 }
      if (category !== 'All') params.category = category
      if (search.trim()) params.search = search.trim()
      
      const res = await getEvents(params)
      setEvents(res.data.data || [])
    } catch (err) {
      console.error('Failed to fetch events:', err)
      setEvents([])
    } finally {
      setLoading(false)
    }
  }, [category, search])

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    
    const formData = new FormData(e.target)
    const data = {
      title: formData.get('title'),
      description: formData.get('description'),
      category: formData.get('category'),
      organizerName: formData.get('organizerName'),
      startDate: new Date(`${formData.get('startDate')}T${formData.get('startTime')}`).toISOString(),
      endDate: new Date(`${formData.get('endDate')}T${formData.get('endTime')}`).toISOString(),
      location: { venue: formData.get('venue') },
      capacity: Number(formData.get('capacity')),
      price: Number(formData.get('price')) || 0,
      status: isAdmin ? 'published' : 'pending',
      submittedBy: user?.name || user?.email
    }
    
    try {
      await createEvent(data)
      alert(isAdmin ? 'Event created!' : 'Event submitted for approval!')
      setShowForm(false)
      fetchEvents()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create event')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (!editingEvent?._id) return
    
    setSubmitting(true)
    const formData = new FormData(e.target)
    const data = {
      title: formData.get('title'),
      description: formData.get('description'),
      category: formData.get('category'),
      organizerName: formData.get('organizerName'),
      startDate: new Date(`${formData.get('startDate')}T${formData.get('startTime')}`).toISOString(),
      endDate: new Date(`${formData.get('endDate')}T${formData.get('endTime')}`).toISOString(),
      location: { venue: formData.get('venue') },
      capacity: Number(formData.get('capacity')),
      price: Number(formData.get('price')) || 0,
    }
    
    try {
      await updateEvent(editingEvent._id, data)
      alert('Event updated!')
      setEditingEvent(null)
      fetchEvents()
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update event')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this event?')) return
    
    try {
      await deleteEvent(id)
      alert('Event deleted!')
      setSelectedEvent(null)
      fetchEvents()
    } catch (err) {
      alert('Failed to delete event')
    }
  }

  const openEditForm = (event) => {
    setSelectedEvent(null)
    setEditingEvent(event)
  }

  return (
    <div className="events-page">
      <div className="events-hero">
        <div className="container">
          <h1 className="events-hero-title">📅 Campus Events</h1>
          <p className="events-hero-sub">Discover workshops, seminars, sports, and more</p>
        </div>
      </div>

      <div className="container events-content">
        <div className="events-toolbar">
          <div className="category-filters">
            {CATEGORIES.map(c => (
              <button
                key={c}
                className={`filter-btn ${category === c ? 'active' : ''}`}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>
          
          <div className="events-search">
            <input
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          {isAuthenticated && (
            <button className="btn-add-event" onClick={() => setShowForm(true)}>
              + {isAdmin ? 'Add Event' : 'Submit Event'}
            </button>
          )}
        </div>

        {loading ? (
          <div className="events-grid">
            {[...Array(4)].map((_, i) => <div key={i} className="skeleton-card" />)}
          </div>
        ) : events.length === 0 ? (
          <div className="events-empty">
            <div className="empty-icon">📅</div>
            <h3>No events found</h3>
            <p>Check back soon or create a new event.</p>
          </div>
        ) : (
          <div className="events-grid">
            {events.map(event => (
              <EventCard key={event._id} event={event} onClick={setSelectedEvent} />
            ))}
          </div>
        )}
      </div>

      {/* Event Detail Modal */}
      {selectedEvent && (
        <div className="modal-overlay" onClick={() => setSelectedEvent(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{selectedEvent.title}</h2>
              <button className="modal-close" onClick={() => setSelectedEvent(null)}>×</button>
            </div>
            <div className="modal-body">
              <p className="event-detail-desc">{selectedEvent.description}</p>
              <div className="event-detail-meta">
                <p><strong>Category:</strong> {selectedEvent.category}</p>
                <p><strong>Organizer:</strong> {selectedEvent.organizerName}</p>
                <p><strong>Start:</strong> {new Date(selectedEvent.startDate).toLocaleString()}</p>
                <p><strong>End:</strong> {new Date(selectedEvent.endDate).toLocaleString()}</p>
                <p><strong>Venue:</strong> {selectedEvent.location?.venue || 'TBA'}</p>
                <p><strong>Capacity:</strong> {selectedEvent.capacity}</p>
                <p><strong>Price:</strong> {selectedEvent.price === 0 ? 'Free' : `LKR ${selectedEvent.price}`}</p>
              </div>
              {(isAdmin || selectedEvent.submittedBy === (user?.name || user?.email)) && (
                <div className="event-detail-actions">
                  <button className="btn-edit" onClick={() => openEditForm(selectedEvent)}>Edit</button>
                  <button className="btn-delete" onClick={() => handleDelete(selectedEvent._id)}>Delete</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Event Modal */}
      {(showForm || editingEvent) && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); setEditingEvent(null); }}>
          <div className="modal-content modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingEvent ? 'Edit Event' : (isAdmin ? 'Add Event' : 'Submit Event')}</h2>
              <button className="modal-close" onClick={() => { setShowForm(false); setEditingEvent(null); }}>×</button>
            </div>
            <form onSubmit={editingEvent ? handleUpdate : handleCreate} className="event-form">
              <div className="form-grid">
                <div className="form-group">
                  <label>Title *</label>
                  <input name="title" defaultValue={editingEvent?.title} required />
                </div>
                <div className="form-group">
                  <label>Category *</label>
                  <select name="category" defaultValue={editingEvent?.category || 'Other'}>
                    {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              
              <div className="form-group">
                <label>Description *</label>
                <textarea name="description" rows="3" defaultValue={editingEvent?.description} required />
              </div>
              
              <div className="form-grid">
                <div className="form-group">
                  <label>Organizer Name *</label>
                  <input name="organizerName" defaultValue={editingEvent?.organizerName} required />
                </div>
                <div className="form-group">
                  <label>Venue</label>
                  <input name="venue" defaultValue={editingEvent?.location?.venue} />
                </div>
              </div>
              
              <div className="form-grid">
                <div className="form-group">
                  <label>Start Date *</label>
                  <input type="date" name="startDate" defaultValue={editingEvent?.startDate?.slice(0,10)} required />
                </div>
                <div className="form-group">
                  <label>Start Time *</label>
                  <input type="time" name="startTime" defaultValue={editingEvent?.startDate ? new Date(editingEvent.startDate).toTimeString().slice(0,5) : '09:00'} required />
                </div>
              </div>
              
              <div className="form-grid">
                <div className="form-group">
                  <label>End Date *</label>
                  <input type="date" name="endDate" defaultValue={editingEvent?.endDate?.slice(0,10)} required />
                </div>
                <div className="form-group">
                  <label>End Time *</label>
                  <input type="time" name="endTime" defaultValue={editingEvent?.endDate ? new Date(editingEvent.endDate).toTimeString().slice(0,5) : '17:00'} required />
                </div>
              </div>
              
              <div className="form-grid">
                <div className="form-group">
                  <label>Capacity *</label>
                  <input type="number" name="capacity" min="1" defaultValue={editingEvent?.capacity || 50} required />
                </div>
                <div className="form-group">
                  <label>Price (LKR)</label>
                  <input type="number" name="price" min="0" defaultValue={editingEvent?.price || 0} />
                </div>
              </div>
              
              <div className="form-actions">
                <button type="button" className="btn-cancel" onClick={() => { setShowForm(false); setEditingEvent(null); }}>Cancel</button>
                <button type="submit" className="btn-submit" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingEvent ? 'Update' : 'Submit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
