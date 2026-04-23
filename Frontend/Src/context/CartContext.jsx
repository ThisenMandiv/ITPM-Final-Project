import React, { createContext, useContext, useState } from 'react'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [cart, setCart] = useState([])
  const [pendingCartAdds, setPendingCartAdds] = useState(0)

  const getItemKey = (item) => item?._id || item?.id

  const addToCart = (item) => {
    const itemKey = getItemKey(item)
    const exists = cart.some(i => getItemKey(i) === itemKey)
    if (exists) return false

    setPendingCartAdds(prev => prev + 1)
    setCart(prev => [...prev, { ...item, qty: 1, selected: true }])
    return true
  }

  const updateQty = (id, qty) => {
    const nextQty = Number.isFinite(Number(qty)) ? Math.max(1, Math.floor(Number(qty))) : 1
    setCart(prev => prev.map(i => getItemKey(i) === id ? { ...i, qty: nextQty } : i))
  }

  const increaseQty = (id) => {
    setCart(prev => prev.map(i => getItemKey(i) === id ? { ...i, qty: i.qty + 1 } : i))
  }

  const decreaseQty = (id) => {
    setCart(prev => prev.map(i => getItemKey(i) === id ? { ...i, qty: Math.max(1, i.qty - 1) } : i))
  }

  const removeFromCart = (id) => setCart(prev => prev.filter(i => getItemKey(i) !== id))

  const toggleItemSelected = (id) => {
    setCart(prev => prev.map(i => getItemKey(i) === id ? { ...i, selected: !i.selected } : i))
  }

  const setAllSelected = (selected) => {
    setCart(prev => prev.map(i => ({ ...i, selected })))
  }

  const clearSelectedItems = () => {
    setCart(prev => prev.filter(i => !i.selected))
    setPendingCartAdds(0)
  }

  const clearPendingCartAdds = () => {
    setPendingCartAdds(0)
  }

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0)
  const selectedItems = cart.filter(item => item.selected)
  const selectedTotal = selectedItems.reduce((sum, i) => sum + i.price * i.qty, 0)

  return (
    <CartContext.Provider value={{ cart, addToCart, updateQty, increaseQty, decreaseQty, removeFromCart, toggleItemSelected, setAllSelected, clearSelectedItems, clearPendingCartAdds, pendingCartAdds, total, selectedItems, selectedTotal }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)