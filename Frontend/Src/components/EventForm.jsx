import React, { useState, useEffect } from 'react'
import { isEnglishName } from '../utils/validators'
import './EventForm.css'

const CATEGORIES = ['Workshop', 'Seminar', 'Sports', 'Music', 'Meetup', 'Other']
const ACCOUNT_NAME_ENGLISH_RE = /^(?=.*[A-Za-z])[A-Za-z. ]+$/
const ACCOUNT_NUMBER_RE = /^\d{10}$/

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Other',
  organizerName: '',
  startDate: '',
  startTime: '01:00',
  endDate: '',
  endTime: '02:00',
  venue: '',
  capacity: 1,
  price: 0,
  accountName: '',
  bankName: '',
  accountNumber: '',
}

function FormField({ label, err, hint, children }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {children}
      {hint && !err && <span className="form-hint">{hint}</span>}
      {err && <span className="form-error">⚠ {err}</span>}
    </div>
  )
}

export default function EventForm({ initial, onSubmit, onCancel, loading, defaultCategory, onInvalidSubmit }) {
  const [form, setForm] = useState({ ...EMPTY_FORM, category: defaultCategory || 'Other' })
  const [errors, setErrors] = useState({})

  const toDateInput = (value) => {
    if (!value) return ''
    const date = new Date(value)
    const offset = date.getTimezoneOffset() * 60000
    return new Date(date.getTime() - offset).toISOString().slice(0, 10)
  }

  const toTimeInput = (value) => {
    if (!value) return ''
    const date = new Date(value)
    const hh = `${date.getHours()}`.padStart(2, '0')
    const mm = `${date.getMinutes()}`.padStart(2, '0')
    return `${hh}:${mm}`
  }

  useEffect(() => {
    if (initial) {
      setForm({
        title: initial.title || '',
        description: initial.description || '',
        category: initial.category || defaultCategory || 'Other',
        organizerName: initial.organizerName || '',
        startDate: toDateInput(initial.startDate),
        startTime: toTimeInput(initial.startDate),
        endDate: toDateInput(initial.endDate),
        endTime: toTimeInput(initial.endDate),
        venue: initial.location?.venue || '',
        capacity: initial.capacity || 1,
        price: initial.price ?? 0,
        accountName: initial.paymentDetails?.accountName || '',
        bankName: initial.paymentDetails?.bankName || '',
        accountNumber: initial.paymentDetails?.accountNumber || '',
      })
      setErrors({})
      return
    }

    setForm({ ...EMPTY_FORM, category: defaultCategory || 'Other' })
    setErrors({})
  }, [initial, defaultCategory])

  const setField = (k, v) => {
    setForm(f => ({ ...f, [k]: v }))
    setErrors(prev => {
      if (!prev[k]) return prev
      const next = { ...prev }
      delete next[k]
      return next
    })
  }

  const validate = () => {
    const e = {}

    if (!form.title.trim())
      e.title = 'Title is required'

    if (!form.description.trim())
      e.description = 'Description is required'

    if (!form.organizerName.trim())
      e.organizerName = 'Organizer name is required'
    else if (!isEnglishName(form.organizerName))
      e.organizerName = 'Name should be English letters only'

    if (!form.startDate) e.startDate = 'Start date is required'
    if (!form.startTime) e.startTime = 'Start time is required'
    if (!form.endDate)   e.endDate   = 'End date is required'
    if (!form.endTime)   e.endTime   = 'End time is required'

    if (form.startDate && form.startTime && form.endDate && form.endTime) {
      const startDateOnly = new Date(form.startDate)
      const endDateOnly = new Date(form.endDate)
      if (endDateOnly < startDateOnly)
        e.endDate = 'End date cannot be before start date'
    }

    if (form.price !== '' && Number(form.price) < 0)
      e.price = 'Price cannot be negative'

    if (Number(form.price || 0) > 0) {
      if (!form.accountName.trim()) {
        e.accountName = 'Account user name is required for paid events'
      } else if (!ACCOUNT_NAME_ENGLISH_RE.test(form.accountName.trim())) {
        e.accountName = 'Account name should contain English letters only'
      }

      if (!form.bankName.trim()) {
        e.bankName = 'Bank is required for paid events'
      }

      if (!form.accountNumber.trim()) {
        e.accountNumber = 'Bank account number is required for paid events'
      } else if (!ACCOUNT_NUMBER_RE.test(form.accountNumber.trim())) {
        e.accountNumber = 'Bank account number must be exactly 10 digits'
      }
    }

    if (form.capacity === '' || form.capacity === null || isNaN(Number(form.capacity)))
      e.capacity = 'Capacity is required'
    else if (Number(form.capacity) < 1)
      e.capacity = 'Capacity must be at least 1'

    return e
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      onInvalidSubmit?.(errs)
      // Scroll to first error
      const first = document.querySelector('.event-form .input-err')
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      organizerName: form.organizerName.trim(),
      price: form.price === '' ? 0 : Number(form.price),
      paymentDetails: Number(form.price || 0) > 0
        ? {
            accountName: form.accountName.trim(),
            bankName: form.bankName.trim(),
            accountNumber: form.accountNumber.trim(),
          }
        : {
            accountName: '',
            bankName: '',
            accountNumber: '',
          },
      capacity: Number(form.capacity),
      startDate: new Date(`${form.startDate}T${form.startTime}`).toISOString(),
      endDate: new Date(`${form.endDate}T${form.endTime}`).toISOString(),
      location: {
        venue: form.venue.trim(),
      },
      status: 'published',
    }
    onSubmit(payload)
  }

  return (
    <form className="event-form" onSubmit={handleSubmit} noValidate>

      <div className="form-grid-2">
        <FormField label="Event Title *" err={errors.title}>
          <div className="input-wrap">
            <input
              className={`form-input ${errors.title ? 'input-err' : ''}`}
              value={form.title}
              onChange={e => setField('title', e.target.value)}
              placeholder="e.g. Annual Sports Meet"
            />
          </div>
        </FormField>
        <FormField label="Category *">
          <select className="form-input" value={form.category} onChange={e => setField('category', e.target.value)}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </FormField>
      </div>

      <FormField label="Description *" err={errors.description}>
        <textarea
          className={`form-input form-textarea ${errors.description ? 'input-err' : ''}`}
          value={form.description}
          onChange={e => setField('description', e.target.value)}
          placeholder="Short event description"
          rows={3}
        />
      </FormField>

      <div className="form-grid-2">
        <FormField label="Organizer Name *" err={errors.organizerName}>
          <input
            className={`form-input ${errors.organizerName ? 'input-err' : ''}`}
            value={form.organizerName}
            onChange={e => setField('organizerName', e.target.value)}
            placeholder="Organizer name"
          />
        </FormField>
        <FormField label="Venue" err={errors.venue}>
          <input
            className="form-input"
            value={form.venue}
            onChange={e => setField('venue', e.target.value)}
            placeholder="Hall / Ground / Online"
          />
        </FormField>
      </div>

      <div className="form-section-label">📅 Date & Time</div>
      <div className="form-grid-2">
        <FormField label="Start Date *" err={errors.startDate}>
          <input type="date" className={`form-input ${errors.startDate ? 'input-err' : ''}`}
            value={form.startDate} onChange={e => setField('startDate', e.target.value)} />
        </FormField>
        <FormField label="Start Time *" err={errors.startTime}>
          <input type="time" className={`form-input ${errors.startTime ? 'input-err' : ''}`}
            value={form.startTime} onChange={e => setField('startTime', e.target.value)} />
        </FormField>
      </div>
      <div className="form-grid-2">
        <FormField label="End Date *" err={errors.endDate}>
          <input type="date" className={`form-input ${errors.endDate ? 'input-err' : ''}`}
            value={form.endDate} onChange={e => setField('endDate', e.target.value)} />
        </FormField>
        <FormField label="End Time *" err={errors.endTime}>
          <input type="time" className={`form-input ${errors.endTime ? 'input-err' : ''}`}
            value={form.endTime} onChange={e => setField('endTime', e.target.value)} />
        </FormField>
      </div>

      <div className="form-grid-2">
        <FormField label="Capacity *" err={errors.capacity} hint="Expected attendees">
          <input type="number" min="1" className={`form-input ${errors.capacity ? 'input-err' : ''}`}
            value={form.capacity} onChange={e => setField('capacity', e.target.value)} />
        </FormField>
        <FormField label="Price (LKR)" err={errors.price} hint="Optional, 0 for free">
          <input type="number" min="0" max="100000" className={`form-input ${errors.price ? 'input-err' : ''}`}
            value={form.price} onChange={e => setField('price', e.target.value)} placeholder="0" />
        </FormField>
      </div>

      {Number(form.price || 0) > 0 && (
        <>
          <div className="form-section-label">Bank Payment Details</div>
          <div className="form-grid-2">
            <FormField label="Account User Name *" err={errors.accountName}>
              <input
                className={`form-input ${errors.accountName ? 'input-err' : ''}`}
                value={form.accountName}
                onChange={e => setField('accountName', e.target.value)}
                placeholder="e.g. A.P.Perera or B A Perera"
              />
            </FormField>
            <FormField label="Bank *" err={errors.bankName}>
              <input
                className={`form-input ${errors.bankName ? 'input-err' : ''}`}
                value={form.bankName}
                onChange={e => setField('bankName', e.target.value)}
                placeholder="e.g. Bank of Ceylon"
              />
            </FormField>
            <FormField label="Bank Account Number *" err={errors.accountNumber}>
              <input
                className={`form-input ${errors.accountNumber ? 'input-err' : ''}`}
                value={form.accountNumber}
                onChange={e => setField('accountNumber', e.target.value)}
                placeholder="10-digit account number"
              />
            </FormField>
          </div>
        </>
      )}

      {Object.keys(errors).filter(key => errors[key]).length > 0 && (
        <div className="form-error-summary">
          ⚠ Please fix {Object.keys(errors).filter(key => errors[key]).length} error{Object.keys(errors).filter(key => errors[key]).length > 1 ? 's' : ''} before submitting.
        </div>
      )}

      <div className="form-actions">
        <button type="button" className="btn-cancel" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-submit" disabled={loading}>
          {loading ? <span className="btn-spinner" /> : null}
          {loading ? 'Saving...' : initial ? 'Update Event' : 'Create Event'}
        </button>
      </div>
    </form>
  )
}
