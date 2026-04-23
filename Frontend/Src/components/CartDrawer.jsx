import React from 'react'
// import { useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import './CartDrawer.css'

export default function CartDrawer({ isOpen, onClose, onNavigate }) {
  // const navigate = useNavigate()
  const { cart, removeFromCart, increaseQty, decreaseQty, toggleItemSelected, setAllSelected, selectedItems, selectedTotal } = useCart()
  const toast = useToast()

  const getItemKey = (item) => item._id || item.id

  const handleCheckout = () => {
    if (selectedItems.length === 0) {
      toast('Select at least one item before checkout.', 'info')
      return
    }

    onClose?.()
    if (onNavigate) {
      onNavigate('payment')
    }
  }

  const allSelected = cart.length > 0 && cart.every(item => item.selected)

  return (
    <>
      {isOpen && <div className="drawer-overlay" onClick={onClose} />}
      <div className={`cart-drawer ${isOpen ? 'open' : ''}`}>
        <div className="drawer-header">
          <h3>Your Cart</h3>
          <button className="drawer-close" onClick={onClose}>✕</button>
        </div>

        {cart.length === 0 ? (
          <div className="cart-empty">
            <div className="cart-empty-icon">🛒</div>
            <p>Your cart is empty</p>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map(item => {
                const itemKey = getItemKey(item)
                return (
                  <div key={itemKey} className={`cart-item ${item.selected ? 'selected' : ''}`}>
                    <label className="cart-item-select" aria-label={`Select ${item.name}`}>
                      <input
                        type="checkbox"
                        checked={!!item.selected}
                        onChange={() => toggleItemSelected(itemKey)}
                      />
                      <span className="cart-item-select-check" />
                    </label>
                    <img src={item.image} alt={item.name} className="cart-item-img" />
                    <div className="cart-item-info">
                      <div className="cart-item-top">
                        <div>
                          <div className="cart-item-name">{item.name}</div>
                          <div className="cart-item-price">LKR {(item.price * item.qty).toLocaleString()}</div>
                        </div>
                        <div className="cart-item-qty-badge">Qty {item.qty}</div>
                      </div>

                      <div className="cart-item-controls">
                        <button type="button" className="cart-qty-btn" onClick={() => decreaseQty(itemKey)} aria-label={`Decrease ${item.name}`}>
                          −
                        </button>
                        <button type="button" className="cart-qty-btn" onClick={() => increaseQty(itemKey)} aria-label={`Increase ${item.name}`}>
                          +
                        </button>
                        <button type="button" className="cart-item-delete" onClick={() => removeFromCart(itemKey)} aria-label={`Delete ${item.name}`}>
                          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                            <path d="M9 3.75A1.75 1.75 0 0 1 10.75 2h2.5A1.75 1.75 0 0 1 15 3.75V4h4a.75.75 0 0 1 0 1.5h-1.06l-.56 12.01A2.25 2.25 0 0 1 15.13 19.5H8.87a2.25 2.25 0 0 1-2.25-1.99L6.06 5.5H5a.75.75 0 0 1 0-1.5h4V3.75Zm1.5.25v0c0-.14.11-.25.25-.25h2.5c.14 0 .25.11.25.25V4h-3v0Zm-1.43 2.5.5 11a.75.75 0 0 0 .75.71h4.66a.75.75 0 0 0 .75-.71l.5-11H9.07ZM10 8.25a.75.75 0 0 1 .75.75v5.5a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Zm4 0a.75.75 0 0 1 .75.75v5.5a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Z" />
                          </svg>
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="cart-footer">
              <label className="cart-select-all">
                <input type="checkbox" checked={allSelected} onChange={(e) => setAllSelected(e.target.checked)} />
                <span>Select all</span>
              </label>
              <div className="cart-total">
                <span>Selected total</span>
                <span className="cart-total-amount">LKR {selectedTotal.toLocaleString()}</span>
              </div>
              <button 
                className="btn-checkout" 
                onClick={handleCheckout}
                style={{ background: '#007bff', color: '#fff', fontSize: '1.1rem', borderRadius: '8px', border: 'none', marginTop: 8 }}
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}