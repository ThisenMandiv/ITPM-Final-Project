import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getSportsItemById } from '../api/sportsItems'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import './SportsItemDetailsPage.css'

const REQUEST_NOTIFICATIONS_KEY = 'student_market_request_notifications'
const ITEM_REPLY_KEY = 'student_market_item_replies'
const ADMIN_NOTIFICATIONS_KEY = 'student_market_admin_notifications'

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

function readReplies() {
  try {
    const raw = localStorage.getItem(ITEM_REPLY_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function saveReplies(map) {
  localStorage.setItem(ITEM_REPLY_KEY, JSON.stringify(map))
}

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

export default function SportsItemDetailsPage() {
  const navigate = useNavigate()
  const { itemId } = useParams()
  const toast = useToast()
  const { isAdmin, isStudent, user } = useAuth()

  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [adminMessage, setAdminMessage] = useState('')
  const [adminUsername, setAdminUsername] = useState('')
  const [replyMessage, setReplyMessage] = useState('')
  const [myReplies, setMyReplies] = useState([])

  useEffect(() => {
    const loadItem = async () => {
      setLoading(true)
      try {
        const res = await getSportsItemById(itemId)
        setItem(res.data?.data || null)
      } catch {
        setItem(null)
      } finally {
        setLoading(false)
      }
    }

    if (itemId) {
      loadItem()
    } else {
      setLoading(false)
    }
  }, [itemId])

  useEffect(() => {
    const userKey = user?.username?.trim().toLowerCase()
    if (!userKey || !itemId) {
      setAdminMessage('')
      setAdminUsername('')
      setMyReplies([])
      return
    }

    const replyMap = readReplies()
    const requestMap = readRequestNotifications()

    if (isStudent) {
      const notifications = Array.isArray(requestMap[userKey]) ? requestMap[userKey] : []
      const matched = notifications
        .filter((note) => note.notificationType === 'admin-message' && note.itemId === itemId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0]

      setAdminMessage(matched?.message || '')
      setAdminUsername(matched?.adminUsername || '')

      const byUser = replyMap?.[userKey] && typeof replyMap[userKey] === 'object' ? replyMap[userKey] : {}
      const replies = Array.isArray(byUser[itemId]) ? byUser[itemId] : []
      setMyReplies(replies)
      return
    }

    if (isAdmin) {
      setAdminMessage('')
      setAdminUsername(user?.username || 'admin')

      const studentKey = item?.submittedBy?.trim()?.toLowerCase()
      const byStudent = studentKey && replyMap?.[studentKey] && typeof replyMap[studentKey] === 'object'
        ? replyMap[studentKey]
        : {}
      const replies = Array.isArray(byStudent[itemId]) ? byStudent[itemId] : []
      setMyReplies(replies)
      return
    }

    setAdminMessage('')
    setAdminUsername('')
    setMyReplies([])
  }, [isAdmin, isStudent, item?.submittedBy, itemId, user?.username])

  const handleReplySubmit = (e) => {
    e.preventDefault()
    const userKey = user?.username?.trim().toLowerCase()
    const text = replyMessage.trim()

    if (!userKey || !itemId) return
    if (!text) {
      toast('Please type a message to reply', 'error')
      return
    }

    if (isAdmin) {
      const studentKey = item?.submittedBy?.trim()?.toLowerCase()
      if (!studentKey) {
        toast('Student not found for this item', 'error')
        return
      }

      const requestMap = readRequestNotifications()
      const existing = Array.isArray(requestMap[studentKey]) ? requestMap[studentKey] : []
      const notificationItem = {
        id: `admin-msg-${item._id || item.id}-${Date.now()}`,
        type: 'request',
        notificationType: 'admin-message',
        entityType: 'sports-item',
        itemId: item._id || item.id || null,
        title: `Admin message for your item: ${item.name}`,
        message: text,
        adminUsername: user?.username || 'admin',
        createdAt: new Date().toISOString(),
      }
      requestMap[studentKey] = [notificationItem, ...existing].slice(0, 30)
      saveRequestNotifications(requestMap)
      window.dispatchEvent(new Event('student-notifications-refresh'))

      setReplyMessage('')
      toast(`Message sent to ${item.submittedBy || 'student'}`, 'success')
      return
    }

    const nextReply = {
      id: `reply-${Date.now()}`,
      message: text,
      createdAt: new Date().toISOString(),
    }

    const replyMap = readReplies()
    const byUser = replyMap?.[userKey] && typeof replyMap[userKey] === 'object' ? replyMap[userKey] : {}
    const existing = Array.isArray(byUser[itemId]) ? byUser[itemId] : []
    byUser[itemId] = [nextReply, ...existing].slice(0, 20)
    replyMap[userKey] = byUser
    saveReplies(replyMap)

    // Create notification for admin that student replied
    if (adminUsername && item) {
      const adminKey = adminUsername.trim().toLowerCase()
      const adminNotifs = readAdminNotifications()
      const adminByUser = adminNotifs?.[adminKey] && typeof adminNotifs[adminKey] === 'object' ? adminNotifs[adminKey] : []
      const notification = {
        id: `student-reply-${Date.now()}`,
        type: 'student-reply',
        studentName: user.username,
        itemId: itemId,
        itemName: item.name,
        message: text,
        createdAt: new Date().toISOString(),
      }
      adminByUser.unshift(notification)
      adminNotifs[adminKey] = adminByUser.slice(0, 30)
      saveAdminNotifications(adminNotifs)
      
      // Trigger refresh for admin notifications
      window.dispatchEvent(new Event('admin-notifications-refresh'))
    }

    setMyReplies(byUser[itemId])
    setReplyMessage('')
    toast('Reply sent to admin', 'success')
  }

  const replyTargetLabel = isAdmin
    ? `Reply to ${item?.submittedBy || 'Student'}`
    : 'Reply to Admin'

  const replyPlaceholder = isAdmin
    ? 'Type your message to student'
    : 'Type your reply message'

  const repliesTitle = isAdmin ? 'Student Replies' : 'Your Replies'
  const latestStudentReply = isAdmin && myReplies.length > 0 ? myReplies[0]?.message : ''

  if (loading) {
    return (
      <div className="sports-item-details-page">
        <div className="container sports-item-details-wrap">Loading item details...</div>
      </div>
    )
  }

  if (!item) {
    return (
      <div className="sports-item-details-page">
        <div className="container sports-item-details-wrap">
          <div className="sports-item-card">
            <h2>Item not found</h2>
            <p>This sports item could not be loaded.</p>
            <button className="sports-item-btn" onClick={() => navigate('/sports')}>Back to Sports</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="sports-item-details-page">
      <div className="container sports-item-details-wrap">
        <div className="sports-item-header">
          <button className="sports-item-btn" onClick={() => navigate('/sports')}>← Back to Sports</button>
          <span className={`sports-item-status ${item.status}`}>{item.status || 'pending'}</span>
        </div>

        <div className="sports-item-card">
          <img src={item.image} alt={item.name} className="sports-item-image" />
          <div className="sports-item-content">
            <h1>{item.name}</h1>
            {isStudent && adminMessage && (
              <div className="sports-item-admin-message">
                <strong>Admin message:</strong>
                <p>{adminMessage}</p>
              </div>
            )}
            {isAdmin && latestStudentReply && (
              <div className="sports-item-admin-message">
                <strong>Latest student message:</strong>
                <p>{latestStudentReply}</p>
              </div>
            )}
            <p className="sports-item-desc">{item.description}</p>

            <div className="sports-item-grid">
              <div><span>Price</span><strong>LKR {item.price}</strong></div>
              <div><span>Condition</span><strong>{item.condition}</strong></div>
              <div><span>Seller</span><strong>{item.seller}</strong></div>
              <div><span>Location</span><strong>{item.location}</strong></div>
            </div>

            {item.status === 'rejected' && item.reviewMessage && (
              <div className="sports-item-reason">Decline reason: {item.reviewMessage}</div>
            )}

            <form className="sports-item-reply" onSubmit={handleReplySubmit}>
              <label>{replyTargetLabel}</label>
              <textarea
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder={replyPlaceholder}
                rows={3}
              />
              <button type="submit" className="sports-item-btn">Send Reply</button>
            </form>

            {myReplies.length > 0 && (
              <div className="sports-item-replies">
                <h4>{repliesTitle}</h4>
                {myReplies.map((reply) => (
                  <div key={reply.id} className="sports-item-reply-item">
                    {reply.message}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
