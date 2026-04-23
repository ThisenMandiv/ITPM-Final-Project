import React, { useState } from 'react'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { isEnglishName, isValidPhoneNumber } from '../utils/validators'
import Modal from './Modal'
import './MerchandiseCard.css'

const REQUEST_NOTIFICATIONS_KEY = 'student_market_request_notifications'
const FALLBACK_ITEM_IMAGE = 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=400&q=80'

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

function ContactModal({ item, onClose }) {
  const { isAdmin, user } = useAuth()
  const [form, setForm] = useState({ name: '', phone: '', message: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)
  const toast = useToast()
  const previewImage = item.image || FALLBACK_ITEM_IMAGE

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: '' })) }

  const validate = () => {
    const e = {}
    if (!isAdmin) {
      if (!form.name.trim())
        e.name = 'Your name is required'
      else if (!isEnglishName(form.name))
        e.name = 'Name should be English letters only'

      if (!form.phone.trim())
        e.phone = 'Phone number is required'
      else if (!isValidPhoneNumber(form.phone))
        e.phone = 'invalid phone  number'
    }

    if (!form.message.trim())
      e.message = 'Message is required'

    return e
  }

  const handleSend = (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    if (isAdmin && item?.submittedBy) {
      const ownerKey = item.submittedBy.trim().toLowerCase()
      if (ownerKey) {
        const map = readRequestNotifications()
        const items = Array.isArray(map[ownerKey]) ? map[ownerKey] : []
        const notificationItem = {
          id: `admin-msg-${item._id || item.id}-${Date.now()}`,
          type: 'request',
          notificationType: 'admin-message',
          entityType: 'sports-item',
          itemId: item._id || item.id || null,
          title: `Admin message for your item: ${item.name}`,
          message: form.message.trim(),
          adminUsername: user?.username || 'admin',
          createdAt: new Date().toISOString(),
        }
        map[ownerKey] = [notificationItem, ...items].slice(0, 30)
        saveRequestNotifications(map)
        window.dispatchEvent(new Event('student-notifications-refresh'))
      }
    }

    setSent(true)
    toast(isAdmin ? 'Message sent. Student will receive a notification.' : `Message sent to ${item.seller}!`, 'success')
  }

  if (sent) return (
    <div className="contact-success">
      <div className="contact-success-icon">✓</div>
      <h3>Message Sent!</h3>
      <p>The seller <strong>{item.seller}</strong> will contact you shortly.</p>
      <button className="btn-close-success" onClick={onClose}>Close</button>
    </div>
  )

  return (
    <form className="contact-form" onSubmit={handleSend} noValidate>
      <div className="contact-item-preview">
        <img src={previewImage} alt={item.name} />
        <div>
          <div className="contact-item-name">{item.name}</div>
          <div className="contact-item-price">LKR {item.price.toLocaleString()}</div>
          <div className="contact-seller-info">Seller: {item.seller} · 📍 {item.location}</div>
        </div>
      </div>

      {isAdmin ? (
        <div className="contact-admin-prefilled">
          <div><strong>Seller Name:</strong> {item.seller || '-'}</div>
          <div><strong>Seller Phone:</strong> {item.sellerPhone || '-'}</div>
        </div>
      ) : (
        <>
          <div className="cf-field">
            <label>Your Name *</label>
            <input type="text" placeholder="e.g. Kamal Perera" value={form.name}
              onChange={e => set('name', e.target.value)} className={errors.name ? 'input-err' : ''} />
            {errors.name && <span className="cf-error">⚠ {errors.name}</span>}
          </div>

          <div className="cf-field">
            <label>Phone Number *</label>
            <input type="tel" placeholder="e.g. 0771234567" value={form.phone}
              onChange={e => set('phone', e.target.value)} className={errors.phone ? 'input-err' : ''} />
            {errors.phone && <span className="cf-error">⚠ {errors.phone}</span>}
          </div>
        </>
      )}

      <div className="cf-field">
        <label>Message *</label>
        <textarea placeholder="Hi, I'm interested in this item..." value={form.message}
          onChange={e => set('message', e.target.value)} rows={3}
          className={errors.message ? 'input-err' : ''} />
        {errors.message && <span className="cf-error">⚠ {errors.message}</span>}
      </div>

      <div className="cf-actions">
        <button type="button" className="btn-cancel-cf" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn-send">📨 Send Message</button>
      </div>
    </form>
  )
}

export default function MerchandiseCard({ item, onViewDetails }) {
  const { addToCart } = useCart()
  const { isAdmin } = useAuth()
  const toast = useToast()
  const [showContact, setShowContact] = useState(false)
  const cardImage = item.image || FALLBACK_ITEM_IMAGE

  const handleAddToCart = () => {
    const added = addToCart(item)
    if (!added) {
      toast('This item is already in cart.', 'info')
      return
    }
    toast(`"${item.name}" added to cart!`, 'success')
  }

  return (
    <>
      <div className="merch-card">
        <div className="merch-img-wrap">
          <img src={cardImage} alt={item.name} className="merch-img" loading="lazy" />
          {item.condition && <span className="merch-condition">{item.condition}</span>}
        </div>
        <div className="merch-body">
          <h3 className="merch-name">{item.name}</h3>
          <p className="merch-desc">{item.description}</p>
          <div className="merch-price">LKR {item.price.toLocaleString()}</div>
          <div className="merch-seller">
            <span className="seller-avatar">{item.seller[0]}</span>
            <span className="seller-name">{item.seller}</span>
            <span className="seller-location">📍 {item.location}</span>
          </div>
          <div className="merch-actions">
            {onViewDetails && (
              <button className="btn-contact" onClick={(e) => { e.stopPropagation(); onViewDetails(item) }}>
                👁 View Details
              </button>
            )}
            <button className="btn-contact" onClick={() => setShowContact(true)}>
              📞 Contact Seller
            </button>
            {!isAdmin && (
              <button className="btn-cart" onClick={(e) => { e.stopPropagation(); handleAddToCart() }}>
                🛒 Add to Cart
              </button>
            )}
          </div>
        </div>
      </div>

      <Modal isOpen={showContact} onClose={() => setShowContact(false)} title="Contact Seller" size="md">
        <ContactModal item={item} onClose={() => setShowContact(false)} />
      </Modal>
    </>
  )
}
