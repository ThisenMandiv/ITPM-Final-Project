import React, { useMemo, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { deleteSportsItem } from '../api/sportsItems'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import './PaymentMethodPage.css'

const SAVED_CARDS_STORAGE_KEY = 'campusmart_saved_cards'
const REGISTRATION_NOTIFICATIONS_KEY = 'student_market_registration_notifications'

function formatCardNumber(value) {
  const digits = value.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(.{4})/g, '$1 ').trim()
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}/${digits.slice(2)}`
}

function detectCardBrand(cardDigits) {
  if (/^4/.test(cardDigits)) return 'visa'
  if (/^5[1-5]/.test(cardDigits)) return 'mastercard'
  return 'card'
}

function maskCardNumber(cardDigits) {
  return `**** **** **** ${cardDigits.slice(-4)}`
}

function normalizeStoredCards(cards) {
  if (!Array.isArray(cards)) return []

  return cards
    .map((card, index) => {
      const fallbackId = `card-stored-${index}-${Date.now()}`
      const fallbackLast4 = String(card?.last4 || '').replace(/\D/g, '').slice(-4)
      const safeLast4 = fallbackLast4.padStart(4, '0')
      const normalizedBrand = String(card?.brand || '').toLowerCase()
      const safeBrand =
        normalizedBrand === 'visa' || normalizedBrand === 'mastercard'
          ? normalizedBrand
          : (index % 2 === 0 ? 'visa' : 'mastercard')
      const safeExpiry = card?.expiryDate || ''

      return {
        id: card?.id || fallbackId,
        brand: safeBrand,
        last4: safeLast4,
        maskedNumber: card?.maskedNumber || `**** **** **** ${safeLast4}`,
        expiryDate: safeExpiry,
      }
    })
    .filter((card) => card.id)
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

function needsDeliveryAddress(item) {
  const condition = String(item?.condition || '').trim().toLowerCase()
  return condition === 'used' || condition === 'like new'
}

function buildCheckoutNoticeMessage(items, now, deliveryAddress) {
  const purchaseDate = now.toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'long',
    day: '2-digit',
  })

  const purchaseTime = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const itemLines = items.map((item) => `- ${item?.name || 'Item'} (x${Number(item?.qty || 1)})`)

  const sellerLines = items.map((item) => {
    const sellerName = item?.seller || 'Unknown seller'
    const sellerPhone = item?.sellerPhone || 'N/A'
    const sellerLocation = item?.location || 'N/A'
    return `- ${sellerName} | phone: ${sellerPhone} | location: ${sellerLocation}`
  })

  return [
    'Purchase completed successfully.',
    '',
    'Purchased Items:',
    ...itemLines,
    '',
    `Purchase Date: ${purchaseDate}`,
    `Purchase Time: ${purchaseTime}`,
    `Delivery Address: ${deliveryAddress || 'N/A'}`,
    '',
    'Seller Information:',
    ...sellerLines,
  ].join('\n')
}

function isRemovableListing(item) {
  const condition = String(item?.condition || '').trim().toLowerCase()
  const itemId = item?._id || item?.id
  return (condition === 'used' || condition === 'like new') && typeof itemId === 'string' && /^[a-f\d]{24}$/i.test(itemId)
}

export default function PaymentMethodPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const { selectedItems, selectedTotal, clearSelectedItems } = useCart()

  const [method, setMethod] = useState('card')
  const [showCardForm, setShowCardForm] = useState(false)
  const [cardNumber, setCardNumber] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [cvv, setCvv] = useState('')
  const [isCheckoutCompleting, setIsCheckoutCompleting] = useState(false)
  const [savedCards, setSavedCards] = useState([])
  const [selectedCardId, setSelectedCardId] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_CARDS_STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      const normalizedCards = normalizeStoredCards(parsed)
      if (normalizedCards.length === 0) return
      setSavedCards(normalizedCards)
      if (normalizedCards[0]?.id) {
        setSelectedCardId(normalizedCards[0].id)
      }
    } catch {
      setSavedCards([])
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(SAVED_CARDS_STORAGE_KEY, JSON.stringify(savedCards))
  }, [savedCards])

  useEffect(() => {
    if (savedCards.length === 0) return
    const selectedCardStillExists = savedCards.some((card) => card.id === selectedCardId)
    if (!selectedCardStillExists) {
      setSelectedCardId(savedCards[0].id)
    }
  }, [savedCards, selectedCardId])

  useEffect(() => {
    if (selectedItems.length === 0 && !isCheckoutCompleting) {
      toast('Select at least one item before checkout.', 'info')
      navigate('/sports?tab=merch', { replace: true })
    }
  }, [selectedItems.length, isCheckoutCompleting, navigate, toast])

  const cardNumberDigits = useMemo(() => cardNumber.replace(/\D/g, ''), [cardNumber])
  const expiryDigits = useMemo(() => expiryDate.replace(/\D/g, ''), [expiryDate])
  const requiresDeliveryAddress = useMemo(
    () => selectedItems.some(needsDeliveryAddress),
    [selectedItems]
  )

  const handleAddCard = (event) => {
    event.preventDefault()

    if (cardNumberDigits.length !== 16) {
      toast('Card number must be 16 digits.', 'error')
      return
    }

    if (expiryDigits.length !== 4) {
      toast('Expiration date is required.', 'error')
      return
    }

    const month = Number(expiryDigits.slice(0, 2))
    if (month < 1 || month > 12) {
      toast('Enter a valid expiration month.', 'error')
      return
    }

    if (cvv.length < 3 || cvv.length > 4) {
      toast('CVV must be 3 or 4 digits.', 'error')
      return
    }

    const newCard = {
      id: `card-${Date.now()}`,
      brand: detectCardBrand(cardNumberDigits),
      last4: cardNumberDigits.slice(-4),
      maskedNumber: maskCardNumber(cardNumberDigits),
      expiryDate,
    }

    setSavedCards((prev) => [...prev, newCard])
    setSelectedCardId(newCard.id)

    setCardNumber('')
    setExpiryDate('')
    setCvv('')
    toast('Card added successfully.', 'success')
    setShowCardForm(false)
  }

  const handlePlaceOrder = async () => {
    if (method === 'card' && !selectedCardId) {
      toast('Add a valid card before placing the order.', 'info')
      return
    }

    const checkoutItems = [...selectedItems]
    if (checkoutItems.length === 0) {
      toast('Select at least one item before checkout.', 'info')
      return
    }

    if (requiresDeliveryAddress && !deliveryAddress.trim()) {
      toast('Delivery address is required for Like New or Used items.', 'error')
      return
    }

    const ownerKey = (user?.username || '').trim().toLowerCase()
    if (ownerKey) {
      const checkoutMoment = new Date()
      const notificationMap = readRegistrationNotifications()
      const existingItems = Array.isArray(notificationMap[ownerKey]) ? notificationMap[ownerKey] : []
      const checkoutNotice = {
        id: `merch-checkout-${Date.now()}`,
        type: 'registration',
        entityType: 'sports-item',
        eventId: null,
        itemId: null,
        title: `Checkout completed (${checkoutItems.length} item${checkoutItems.length > 1 ? 's' : ''})`,
        message: buildCheckoutNoticeMessage(
          checkoutItems,
          checkoutMoment,
          requiresDeliveryAddress ? deliveryAddress.trim() : ''
        ),
        createdAt: checkoutMoment.toISOString(),
      }
      notificationMap[ownerKey] = [checkoutNotice, ...existingItems].slice(0, 20)
      saveRegistrationNotifications(notificationMap)
    }

    const removableListings = checkoutItems.filter(isRemovableListing)
    if (removableListings.length > 0) {
      const results = await Promise.allSettled(
        removableListings.map((item) => deleteSportsItem(item._id || item.id))
      )
      const failedCount = results.filter((result) => result.status === 'rejected').length
      if (failedCount > 0) {
        toast('Some purchased used items could not be removed from feed automatically.', 'info')
      }
    }

    setIsCheckoutCompleting(true)
    clearSelectedItems()
    // --- Notification Bell Integration ---
    try {
      const notifKey = (user?.username || '').trim().toLowerCase();
      const notifMap = JSON.parse(localStorage.getItem('student_market_request_notifications') || '{}');
      const notifList = Array.isArray(notifMap[notifKey]) ? notifMap[notifKey] : [];
      const notif = {
        id: 'order-' + Date.now(),
        type: 'order',
        message: 'Your order was placed successfully!',
        createdAt: new Date().toISOString(),
        read: false,
      };
      notifMap[notifKey] = [notif, ...notifList];
      localStorage.setItem('student_market_request_notifications', JSON.stringify(notifMap));
      window.dispatchEvent(new Event('student-notifications-refresh'));
    } catch (e) {
      // fail silently
    }
    toast('item purchurse successfully', 'success')
    navigate('/sports?tab=merch')
  }

  return (
    <div className="payment-page">
      <div className="container payment-layout">
        <div className="payment-panel">
          <div className="payment-head">
            <h1>Select Payment Method</h1>
            <p>Choose how you want to pay for your selected items.</p>
          </div>

          <div className={`method-card ${method === 'card' ? 'active' : ''}`}>
            <label className="method-select">
              <input
                type="radio"
                name="payment-method"
                checked={method === 'card'}
                onChange={() => setMethod('card')}
              />
              <div>
                <div className="method-title">Card</div>
                <div className="method-sub">Debit or credit card payment</div>
              </div>
            </label>

            {method === 'card' && (
              <div className="method-body">
                <div className="saved-cards-heading">Cards</div>
                {savedCards.length > 0 && (
                  <div className="saved-cards-list">
                    {savedCards.map((card) => (
                      <label key={card.id} className={`saved-card-option ${selectedCardId === card.id ? 'active' : ''}`}>
                        <input
                          type="radio"
                          name="saved-card"
                          checked={selectedCardId === card.id}
                          onChange={() => setSelectedCardId(card.id)}
                        />
                        <div className={`card-logo ${card.brand === 'mastercard' ? 'mastercard' : 'visa'}`} aria-hidden="true">
                          {card.brand === 'mastercard' ? (
                            <div className="mc-logo">
                              <span className="mc-circle mc-red" />
                              <span className="mc-circle mc-orange" />
                              <span className="mc-text">MasterCard</span>
                            </div>
                          ) : (
                            <>
                              <span className="visa-mark">VISA</span>
                            </>
                          )}
                        </div>
                        <div className="saved-card-meta">
                          <strong>{card.maskedNumber}</strong>
                          <span>Expires {card.expiryDate}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                {savedCards.length === 0 && (
                  <p className="saved-cards-empty">No saved cards yet. Add a new card to continue.</p>
                )}

                {!showCardForm ? (
                  <button type="button" className="btn-add-card" onClick={() => setShowCardForm(true)}>
                    + Add a new card
                  </button>
                ) : (
                  <form className="card-form" onSubmit={handleAddCard} noValidate>
                    <div className="card-form-head">
                      <div>
                        <h3>Add a new card</h3>
                        <p>All data is safeguarded</p>
                      </div>
                    </div>

                    <div className="card-brand-row" aria-hidden="true">
                      <span className="brand-chip visa">VISA</span>
                      <span className="brand-chip mc">
                        <span className="mc-circle mc-red" />
                        <span className="mc-circle mc-orange" />
                      </span>
                      <span className="brand-chip">AMEX</span>
                      <span className="brand-chip">DISC</span>
                    </div>

                    <div className="card-number-label-row">
                      <label>Card number</label>
                      <button type="button" className="scan-card-btn">Scan card</button>
                    </div>

                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="Card number"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    />

                    <div className="card-row">
                      <label>
                        Expiration Date
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="MM/YY"
                          value={expiryDate}
                          onChange={(e) => setExpiryDate(formatExpiry(e.target.value))}
                        />
                      </label>

                      <label>
                        CVV
                        <input
                          type="password"
                          inputMode="numeric"
                          placeholder="3-4 digits"
                          value={cvv}
                          maxLength={4}
                          onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        />
                      </label>
                    </div>

                    <div className="billing-row">
                      <div className="billing-title">Billing address</div>
                      <button type="button" className="billing-edit-btn">Edit</button>
                    </div>
                    <p className="billing-value">Thrisala Weerasekara, No 7, Watabagaya, Hirana, Panadura</p>

                    <div className="security-note-box">
                      <strong>CampusMart protects your card information</strong>
                      <ul>
                        <li>We follow PCI DSS practices when handling card data.</li>
                        <li>Card information is secure and uncompromised.</li>
                        <li>All payment data is safeguarded.</li>
                      </ul>
                    </div>

                    <div className="card-form-actions">
                      <button type="button" className="btn-light" onClick={() => setShowCardForm(false)}>
                        Cancel
                      </button>
                      <button type="submit" className="btn-add-card-strong">
                        Add your card
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>

          <div className={`method-card ${method === 'cod' ? 'active' : ''}`}>
            <label className="method-select">
              <input
                type="radio"
                name="payment-method"
                checked={method === 'cod'}
                onChange={() => setMethod('cod')}
              />
              <div>
                <div className="method-title">COD</div>
                <div className="method-sub">Cash on Delivery</div>
              </div>
            </label>
            {method === 'cod' && (
              <p className="cod-note">Pay when your order is delivered.</p>
            )}
          </div>

          {requiresDeliveryAddress && (
            <div className="method-card active">
              <div className="method-title">Delivery Address</div>
              <div className="method-sub">Required for Like New or Used item purchases</div>
              <div className="method-body">
                <label className="payment-address-label" htmlFor="delivery-address">
                  Enter delivery address
                </label>
                <textarea
                  id="delivery-address"
                  className="payment-address-input"
                  rows={3}
                  placeholder="House number, street, city"
                  value={deliveryAddress}
                  onChange={(event) => setDeliveryAddress(event.target.value)}
                />
              </div>
            </div>
          )}

          <div className="payment-actions">
            <button type="button" className="btn-light" onClick={() => navigate('/sports?tab=merch')}>
              Back
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={handlePlaceOrder}
            >
              Place Order
            </button>
          </div>
        </div>

        <aside className="payment-summary">
          <h2>Order Summary</h2>
          <div className="summary-line">
            <span>Selected items</span>
            <strong>{selectedItems.length}</strong>
          </div>
          <div className="summary-line total">
            <span>Total</span>
            <strong>LKR {selectedTotal.toLocaleString()}</strong>
          </div>
        </aside>
      </div>
    </div>
  )
}
