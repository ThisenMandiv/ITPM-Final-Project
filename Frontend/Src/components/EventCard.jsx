import React, { useState, useEffect } from 'react'
import './EventCard.css'

const CATEGORY_IMAGES = {
  Workshop:  'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=400&q=80',
  Seminar:   'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&q=80',
  Sports:    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=400&q=80',
  Music:     'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&q=80',
  Meetup:    'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=400&q=80',
  Other:     'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=400&q=80',
}

const TITLE_IMAGE_RULES = [
  {
    keywords: ['sliit walk', 'annual walk', 'campus walk', 'student walk', 'walk', 'parade', 'march', 'procession'],
    image: 'https://www.idm.edu/wp-content/uploads/2021/09/40654327_1343044155829429_8181477193491152896_n.jpg',
  },
  {
    keywords: ['e-sports', 'esports', 'valorant', 'fifa', 'gaming'],
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&q=80',
  },
  {
    keywords: ['badminton'],
    image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=400&q=80',
  },
  {
    keywords: ['chess'],
    image: 'https://images.unsplash.com/photo-1560174038-da43ac74f01b?w=400&q=80',
  },
  {
    keywords: ['blood donation', 'donation drive'],
    image: 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?w=400&q=80',
  },
  {
    keywords: ['food carnival', 'food festival', 'food fest', 'food'],
    image: 'https://images.unsplash.com/photo-1513639776629-7b61b0ac49cb?w=400&q=80',
  },
]

const CATEGORY_COLORS = {
  Workshop: '#2563eb', Seminar: '#7c3aed', Sports: '#10b981',
  Music: '#f59e0b', Meetup: '#ec4899', Other: '#64748b',
}

function Countdown({ date }) {
  const [diff, setDiff] = useState(null)

  useEffect(() => {
    const calc = () => {
      const ms = new Date(date) - new Date()
      if (ms <= 0) { setDiff(null); return }
      const d = Math.floor(ms / 86400000)
      const h = Math.floor((ms % 86400000) / 3600000)
      const m = Math.floor((ms % 3600000) / 60000)
      setDiff({ d, h, m })
    }
    calc()
    const t = setInterval(calc, 60000)
    return () => clearInterval(t)
  }, [date])

  if (!diff) return null
  return (
    <div className="countdown">
      ⏱ {diff.d > 0 ? `${diff.d}d ` : ''}{diff.h}h {diff.m}m left
    </div>
  )
}

export default function EventCard({ event, onClick }) {
  const title = (event.title || '').toLowerCase()
  const titleImage = TITLE_IMAGE_RULES.find((rule) =>
    rule.keywords.some((keyword) => title.includes(keyword))
  )?.image
  const img = event.imageUrl || titleImage || CATEGORY_IMAGES[event.category] || CATEGORY_IMAGES.Other
  const color = CATEGORY_COLORS[event.category] || '#64748b'
  const date = new Date(event.startDate)

  return (
    <div className="event-card" onClick={() => onClick && onClick(event)}>
      <div className="event-card-img-wrap">
        <img src={img} alt={event.title} className="event-card-img" loading="lazy" />
        <span className="event-badge" style={{ background: color }}>{event.category}</span>
        <Countdown date={event.startDate} />
      </div>
      <div className="event-card-body">
        <h3 className="event-card-title">{event.title}</h3>
        <p className="event-card-desc">{event.description}</p>
        <div className="event-card-meta">
          <span>📅 {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          <span>🕐 {date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        {event.location?.venue && (
          <div className="event-card-venue">📍 {event.location.venue}</div>
        )}
        <div className="event-card-footer">
          <span className="event-organizer">👤 {event.organizerName}</span>
          <span className="event-price">{event.price === 0 ? 'Free' : `LKR ${event.price}`}</span>
        </div>
      </div>
    </div>
  )
}
