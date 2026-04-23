import React, { useEffect, useState } from 'react'
import { isEnglishName, isValidPhoneNumber } from '../utils/validators'
import './EventForm.css'

const CONDITIONS = ['New', 'Like New', 'Used']

const EMPTY_FORM = {
  name: '',
  description: '',
  seller: '',
  sellerPhone: '',
  location: '',
  price: '',
  condition: 'New',
  image: '',
  imageName: '',
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = dataUrl
  })
}

async function compressImageFile(file) {
  const sourceDataUrl = await readFileAsDataUrl(file)
  const image = await loadImage(sourceDataUrl)

  const maxDimension = 1280
  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height))
  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return sourceDataUrl

  ctx.drawImage(image, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', 0.75)
}

export default function SportsItemForm({ initial = null, onSubmit, onCancel, loading, submitLabel = 'Add Item', onInvalidSubmit }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (!initial) {
      setForm(EMPTY_FORM)
      return
    }

    setForm({
      name: initial.name || '',
      description: initial.description || '',
      seller: initial.seller || '',
      sellerPhone: initial.sellerPhone || '',
      location: initial.location || '',
      price: String(initial.price ?? ''),
      condition: initial.condition || 'New',
      image: initial.image || '',
      imageName: '',
    })
    setErrors({})
  }, [initial])

  const setField = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }))
    setErrors(prev => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const validate = () => {
    const nextErrors = {}

    if (!form.name.trim()) nextErrors.name = 'Item name is required'
    if (!form.description.trim()) nextErrors.description = 'Description is required'
    if (!form.seller.trim()) {
      nextErrors.seller = 'Seller name is required'
    } else if (!isEnglishName(form.seller)) {
      nextErrors.seller = 'Name should be English letters only'
    }
    if (!isValidPhoneNumber(form.sellerPhone)) {
      nextErrors.sellerPhone = 'invalid phone  number'
    }
    if (!form.location.trim()) nextErrors.location = 'Location is required'

    if (form.price === '' || Number.isNaN(Number(form.price))) {
      nextErrors.price = 'Enter a valid price'
    } else if (Number(form.price) < 0) {
      nextErrors.price = 'Price cannot be negative'
    }

    if (!form.image) {
      nextErrors.image = 'Item image is required'
    }

    return nextErrors
  }

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) {
      setField('image', '')
      setField('imageName', '')
      return
    }

    try {
      const compressedImage = await compressImageFile(file)
      setField('image', compressedImage)
      setField('imageName', file.name)
    } catch {
      setField('image', '')
      setField('imageName', '')
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const nextErrors = validate()

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      const first = document.querySelector('.input-err')
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' })
      onInvalidSubmit?.()
      return
    }

    onSubmit({
      name: form.name.trim(),
      description: form.description.trim(),
      seller: form.seller.trim(),
      sellerPhone: form.sellerPhone.trim(),
      location: form.location.trim(),
      price: Number(form.price),
      condition: form.condition,
      image: form.image,
    })
  }

  return (
    <form className="event-form" onSubmit={handleSubmit} noValidate>
      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label">Item Name *</label>
          <input
            className={`form-input ${errors.name ? 'input-err' : ''}`}
            value={form.name}
            onChange={e => setField('name', e.target.value)}
            placeholder="e.g. Cricket Bat"
          />
          {errors.name && <span className="form-error">⚠ {errors.name}</span>}
        </div>
        <div className="form-group">
          <label className="form-label">Condition *</label>
          <select
            className="form-input"
            value={form.condition}
            onChange={e => setField('condition', e.target.value)}
          >
            {CONDITIONS.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Description *</label>
        <textarea
          className={`form-input form-textarea ${errors.description ? 'input-err' : ''}`}
          value={form.description}
          onChange={e => setField('description', e.target.value)}
          rows={3}
          placeholder="Short item description"
        />
        {errors.description && <span className="form-error">⚠ {errors.description}</span>}
      </div>

      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label">Seller *</label>
          <input
            className={`form-input ${errors.seller ? 'input-err' : ''}`}
            value={form.seller}
            onChange={e => setField('seller', e.target.value)}
            placeholder="Your name"
          />
          {errors.seller && <span className="form-error">⚠ {errors.seller}</span>}
        </div>
        <div className="form-group">
          <label className="form-label">Seller Phone *</label>
          <input
            className={`form-input ${errors.sellerPhone ? 'input-err' : ''}`}
            value={form.sellerPhone}
            onChange={e => setField('sellerPhone', e.target.value)}
            placeholder="e.g. 0771234567"
          />
          {errors.sellerPhone && <span className="form-error">⚠ {errors.sellerPhone}</span>}
        </div>
        <div className="form-group">
          <label className="form-label">Location *</label>
          <input
            className={`form-input ${errors.location ? 'input-err' : ''}`}
            value={form.location}
            onChange={e => setField('location', e.target.value)}
            placeholder="Colombo"
          />
          {errors.location && <span className="form-error">⚠ {errors.location}</span>}
        </div>
      </div>

      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label">Price (LKR) *</label>
          <input
            type="number"
            min="0"
            className={`form-input ${errors.price ? 'input-err' : ''}`}
            value={form.price}
            onChange={e => setField('price', e.target.value)}
            placeholder="0"
          />
          {errors.price && <span className="form-error">⚠ {errors.price}</span>}
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">Item Picture *</label>
        <input
          type="file"
          accept="image/*"
          className={`form-input ${errors.image ? 'input-err' : ''}`}
          onChange={handleImageChange}
        />
        {form.imageName && <span className="form-help">Selected: {form.imageName}</span>}
        {form.image && <img src={form.image} alt="Item preview" className="item-image-preview" />}
        {errors.image && <span className="form-error">⚠ {errors.image}</span>}
      </div>

      <div className="form-actions">
        <button type="button" className="btn-cancel" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-submit" disabled={loading}>
          {loading ? <span className="btn-spinner" /> : null}
          {loading ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
