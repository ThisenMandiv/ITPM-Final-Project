import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getEventById } from '../api/events'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { isEnglishName, isValidPhoneNumber, isValidStudentId } from '../utils/validators'
import './EventRegistrationPage.css'

const REGISTRATIONS_KEY = 'student_market_event_registrations'
const REGISTRATION_NOTIFICATIONS_KEY = 'student_market_registration_notifications'

function readRegistrations() {
  try {
    const raw = localStorage.getItem(REGISTRATIONS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveRegistrations(registrations) {
  localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(registrations))
}

function readRegistrationNotifications() {
  try {
    const raw = localStorage.getItem(REGISTRATION_NOTIFICATIONS_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function saveRegistrationNotifications(map) {
  localStorage.setItem(REGISTRATION_NOTIFICATIONS_KEY, JSON.stringify(map))
}

function formatEventDate(dateText) {
  if (!dateText) return '-'
  const value = new Date(dateText)
  return value.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatEventTime(startDate, endDate) {
  if (!startDate || !endDate) return '-'
  const start = new Date(startDate)
  const end = new Date(endDate)
  return `${start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
}

export default function EventRegistrationPage() {
  const navigate = useNavigate()
  const { eventId } = useParams()
  const toast = useToast()
  const { user } = useAuth()

  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState({
    studentName: '',
    studentId: user?.username || '',
    year: '',
    semester: '',
    phoneNumber: '',
    paymentSlipFile: null,
  })

  const isPaidEvent = useMemo(() => Number(event?.price || 0) > 0, [event?.price])

  useEffect(() => {
    const loadEvent = async () => {
      setLoading(true)
      try {
        const res = await getEventById(eventId)
        setEvent(res.data?.data || null)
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

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const validate = () => {
    const nextErrors = {}

    const cleanName = form.studentName.trim()
    if (!cleanName) {
      nextErrors.studentName = 'Student name is required'
    } else if (!isEnglishName(cleanName)) {
      nextErrors.studentName = 'Name should be English letters only'
    }
    if (!form.studentId.trim()) {
      nextErrors.studentId = 'Student ID is required'
    } else if (!isValidStudentId(form.studentId)) {
      nextErrors.studentId = 'invalid id number'
    }
    if (!form.year.trim()) nextErrors.year = 'Year is required'
    if (!form.semester.trim()) nextErrors.semester = 'Semester is required'

    if (!form.phoneNumber.replace(/\s+/g, '')) {
      nextErrors.phoneNumber = 'Phone number is required'
    } else if (!isValidPhoneNumber(form.phoneNumber)) {
      nextErrors.phoneNumber = 'invalid phone  number'
    }

    if (isPaidEvent && !form.paymentSlipFile) {
      nextErrors.paymentSlipFile = 'Payment slip image is required for paid events'
    }

    return nextErrors
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const nextErrors = validate()
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }

    setSaving(true)
    try {
      const existing = readRegistrations()
      const duplicate = existing.find((item) => (
        item.eventId === event?._id && item.studentId.toLowerCase() === form.studentId.trim().toLowerCase()
      ))

      if (duplicate) {
        toast('You are already registered for this event', 'error')
        setSaving(false)
        return
      }

      const nextRecord = {
        id: `${Date.now()}`,
        eventId: event?._id,
        eventTitle: event?.title,
        eventDate: event?.startDate,
        eventTime: formatEventTime(event?.startDate, event?.endDate),
        eventVenue: event?.location?.venue || '-',
        eventPrice: Number(event?.price || 0),
        studentName: form.studentName.trim(),
        studentId: form.studentId.trim(),
        year: form.year.trim(),
        semester: form.semester.trim(),
        phoneNumber: form.phoneNumber.trim(),
        paymentSlipFileName: form.paymentSlipFile?.name || null,
        submittedAt: new Date().toISOString(),
      }

      saveRegistrations([nextRecord, ...existing])

      const ownerKey = (user?.username || form.studentId || '').trim().toLowerCase()
      if (ownerKey) {
        const notificationMap = readRegistrationNotifications()
        const existingItems = Array.isArray(notificationMap[ownerKey]) ? notificationMap[ownerKey] : []
        const notificationItem = {
          id: `reg-${nextRecord.id}`,
          type: 'registration',
          eventId: nextRecord.eventId,
          title: `Successfully registered: ${nextRecord.eventTitle}`,
          message: `Date: ${formatEventDate(nextRecord.eventDate)} • Time: ${nextRecord.eventTime} • Venue: ${nextRecord.eventVenue}`,
          createdAt: new Date().toISOString(),
        }
        notificationMap[ownerKey] = [notificationItem, ...existingItems].slice(0, 20)
        saveRegistrationNotifications(notificationMap)
      }

      window.dispatchEvent(new Event('student-notifications-refresh'))
      toast(`Registration submitted for ${event?.title}`, 'success')
      navigate('/events')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="event-registration-page">
        <div className="container event-registration-wrap">Loading event details...</div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="event-registration-page">
        <div className="container event-registration-wrap">
          <div className="registration-card">
            <h2>Event not found</h2>
            <p>This event could not be loaded for registration.</p>
            <button className="registration-btn" onClick={() => navigate('/events')}>Back to Events</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="event-registration-page">
      <div className="container event-registration-wrap">
        <form className="registration-card" onSubmit={handleSubmit} noValidate>
          <h1 className="registration-title">Event Registration</h1>
          <p className="registration-sub">Fill your details to register for this event.</p>

          <div className="event-summary">
            <h3>Event Details</h3>
            <div className="event-summary-grid">
              <div>
                <span className="summary-label">Event Name</span>
                <span className="summary-value">{event.title}</span>
              </div>
              <div>
                <span className="summary-label">Date</span>
                <span className="summary-value">{formatEventDate(event.startDate)}</span>
              </div>
              <div>
                <span className="summary-label">Time</span>
                <span className="summary-value">{formatEventTime(event.startDate, event.endDate)}</span>
              </div>
              <div>
                <span className="summary-label">Venue</span>
                <span className="summary-value">{event.location?.venue || '-'}</span>
              </div>
              <div>
                <span className="summary-label">Price</span>
                <span className="summary-value">{Number(event.price || 0) === 0 ? 'Free Entry' : `LKR ${event.price}`}</span>
              </div>
            </div>
          </div>

          <div className="registration-grid">
            <div className="registration-field">
              <label>Student Name *</label>
              <input
                type="text"
                value={form.studentName}
                onChange={(e) => setField('studentName', e.target.value)}
                className={errors.studentName ? 'input-err' : ''}
              />
              {errors.studentName && <span className="field-error">⚠ {errors.studentName}</span>}
            </div>

            <div className="registration-field">
              <label>Student ID Number *</label>
              <input
                type="text"
                value={form.studentId}
                onChange={(e) => setField('studentId', e.target.value)}
                className={errors.studentId ? 'input-err' : ''}
              />
              {errors.studentId && <span className="field-error">⚠ {errors.studentId}</span>}
            </div>

            <div className="registration-field">
              <label>Year *</label>
              <input
                type="text"
                placeholder="e.g. 2nd Year"
                value={form.year}
                onChange={(e) => setField('year', e.target.value)}
                className={errors.year ? 'input-err' : ''}
              />
              {errors.year && <span className="field-error">⚠ {errors.year}</span>}
            </div>

            <div className="registration-field">
              <label>Semester *</label>
              <input
                type="text"
                placeholder="e.g. Semester 1"
                value={form.semester}
                onChange={(e) => setField('semester', e.target.value)}
                className={errors.semester ? 'input-err' : ''}
              />
              {errors.semester && <span className="field-error">⚠ {errors.semester}</span>}
            </div>

            <div className="registration-field registration-full">
              <label>Phone Number *</label>
              <input
                type="tel"
                placeholder="e.g. 0771234567"
                value={form.phoneNumber}
                onChange={(e) => setField('phoneNumber', e.target.value)}
                className={errors.phoneNumber ? 'input-err' : ''}
              />
              {errors.phoneNumber && <span className="field-error">⚠ {errors.phoneNumber}</span>}
            </div>

            {isPaidEvent && (
              <div className="registration-field registration-full">
                <label>Payment Slip Image *</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setField('paymentSlipFile', e.target.files?.[0] || null)}
                  className={errors.paymentSlipFile ? 'input-err' : ''}
                />
                {form.paymentSlipFile && <span className="file-name">Selected: {form.paymentSlipFile.name}</span>}
                {errors.paymentSlipFile && <span className="field-error">⚠ {errors.paymentSlipFile}</span>}
              </div>
            )}
          </div>

          <div className="registration-actions">
            <button type="button" className="registration-btn secondary" onClick={() => navigate('/events')}>
              Cancel
            </button>
            <button type="submit" className="registration-btn" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit Registration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
