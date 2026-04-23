import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { deleteEvent, getEventById, updateEvent } from '../api/events'
import EventDetail from '../components/EventDetail'
import EventForm from '../components/EventForm'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { applyLocalRegistrationCounts, isUserRegisteredForEvent, readRegistrations } from '../utils/registrations'
import './EventDetailsPage.css'

const ADMIN_NOTIFICATIONS_KEY = 'student_market_admin_notifications'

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

export default function EventDetailsPage() {
  const navigate = useNavigate()
  const { eventId } = useParams()
  const toast = useToast()
  const { isAdmin, isStudent, user } = useAuth()

  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const loadEvent = async () => {
      setLoading(true)
      try {
        const res = await getEventById(eventId)
        const loadedEvent = res.data?.data || null
        if (!loadedEvent) {
          setEvent(null)
          return
        }
        const registrations = readRegistrations()
        const [withLocalCount] = applyLocalRegistrationCounts([loadedEvent], registrations)
        setEvent(withLocalCount || loadedEvent)
      } catch {
        setEvent(null)
      } finally {
        setLoading(false)
      }
    }

    if (eventId) {
      loadEvent()
    } else {
      setLoading(false)
    }
  }, [eventId])

  const handleRegister = () => {
    if (!event?._id) return
    navigate(`/events/register/${event._id}`)
  }

  const handleUpdate = async (data) => {
    if (!event?._id) return
    setSubmitting(true)
    try {
      const res = await updateEvent(event._id, data)
      setEvent(res.data?.data || { ...event, ...data })
      setEditing(false)
      toast('Event updated successfully', 'success')
    } catch (err) {
      toast(err.response?.data?.message || 'Update failed', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!event?._id) return
    const ok = window.confirm(`Delete event "${event.title}"?`)
    if (!ok) return

    try {
      await deleteEvent(event._id)
      toast('Event deleted', 'info')
      navigate('/events')
    } catch (err) {
      toast(err.response?.data?.message || 'Delete failed', 'error')
    }
  }

  const handleRequestEventEdit = (targetEvent) => {
    const studentKey = user?.username?.trim().toLowerCase()
    if (!isStudent || !studentKey || !targetEvent?._id) {
      toast('Unable to send edit request', 'error')
      return
    }

    const ownerKey = (targetEvent.submittedBy || '').trim().toLowerCase()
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
      id: `event-edit-request-${targetEvent._id}-${Date.now()}`,
      type: 'event-edit-request',
      eventId: targetEvent._id,
      eventName: targetEvent.title,
      studentName: user.username,
      message: details.trim(),
      createdAt: new Date().toISOString(),
    }

    adminMap[adminKey] = [requestItem, ...existing].slice(0, 30)
    saveAdminNotifications(adminMap)
    window.dispatchEvent(new Event('admin-notifications-refresh'))
    toast('Edit request sent to admin', 'success')
  }

  const isAlreadyRegistered = Boolean(
    event?._id && isUserRegisteredForEvent(event._id, user?.username, readRegistrations())
  )

  if (loading) {
    return (
      <div className="event-details-page">
        <div className="container event-details-wrap">Loading event details...</div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="event-details-page">
        <div className="container event-details-wrap">
          <div className="event-details-card">
            <h2>Event not found</h2>
            <p>This event could not be loaded.</p>
            <button className="event-details-btn" onClick={() => navigate('/events')}>Back to Events</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="event-details-page">
      <div className="container event-details-wrap">
        <div className="event-details-header">
          <button className="event-details-btn" onClick={() => navigate('/events')}>← Back to Events</button>
        </div>

        <div className="event-details-card">
          <EventDetail
            event={event}
            showRegister={isStudent && event.status === 'published' && !isAlreadyRegistered}
            isRegistered={isAlreadyRegistered}
            onRegister={handleRegister}
            isAdminView={isAdmin}
            onEdit={() => setEditing(true)}
            showEditRequest={isStudent && event.status === 'published' && event?.submittedBy?.trim()?.toLowerCase() === user?.username?.trim()?.toLowerCase()}
            onRequestEdit={handleRequestEventEdit}
          />
          {isAdmin && event.status === 'published' && (
            <div className="event-details-admin-actions">
              <button className="event-details-edit" onClick={() => setEditing(true)}>✏️ Edit</button>
              <button className="event-details-delete" onClick={handleDelete}>🗑 Delete</button>
            </div>
          )}
        </div>
      </div>

      <Modal isOpen={editing} onClose={() => setEditing(false)} title="Edit Event" size="lg">
        <EventForm
          initial={event}
          onSubmit={handleUpdate}
          onCancel={() => setEditing(false)}
          loading={submitting}
          submitLabel="Save Changes"
        />
      </Modal>
    </div>
  )
}
