import React, { useCallback } from 'react'
import './EventDetail.css'

const CATEGORY_IMAGES = {
  Workshop:  'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&q=80',
  Seminar:   'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80',
  Sports:    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&q=80',
  Music:     'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80',
  Meetup:    'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800&q=80',
  Other:     'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&q=80',
}

const TITLE_IMAGE_RULES = [
  {
    keywords: ['sliit walk', 'annual walk', 'campus walk', 'student walk', 'walk', 'parade', 'march', 'procession'],
    image: 'https://www.idm.edu/wp-content/uploads/2021/09/40654327_1343044155829429_8181477193491152896_n.jpg',
  },
  {
    keywords: ['e-sports', 'esports', 'valorant', 'fifa', 'gaming'],
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&q=80',
  },
  {
    keywords: ['badminton'],
    image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&q=80',
  },
  {
    keywords: ['chess'],
    image: 'https://images.unsplash.com/photo-1560174038-da43ac74f01b?w=800&q=80',
  },
  {
    keywords: ['blood donation', 'donation drive'],
    image: 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?w=800&q=80',
  },
  {
    keywords: ['food carnival', 'food festival', 'food fest', 'food'],
    image: 'https://images.unsplash.com/photo-1513639776629-7b61b0ac49cb?w=800&q=80',
  },
]

const CATEGORY_THEMES = {
  Workshop: { primary: '#2563eb', secondary: '#0f172a', glow: 'rgba(37, 99, 235, 0.22)' },
  Seminar: { primary: '#7c3aed', secondary: '#111827', glow: 'rgba(124, 58, 237, 0.22)' },
  Sports: { primary: '#10b981', secondary: '#064e3b', glow: 'rgba(16, 185, 129, 0.22)' },
  Music: { primary: '#f59e0b', secondary: '#7c2d12', glow: 'rgba(245, 158, 11, 0.22)' },
  Meetup: { primary: '#ec4899', secondary: '#831843', glow: 'rgba(236, 72, 153, 0.22)' },
  Other: { primary: '#0ea5e9', secondary: '#0f172a', glow: 'rgba(14, 165, 233, 0.22)' },
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = src
  })
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  if (words.length === 0) return y

  let line = ''
  let linesUsed = 0

  for (let index = 0; index < words.length; index += 1) {
    const testLine = line ? `${line} ${words[index]}` : words[index]
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y)
      line = words[index]
      y += lineHeight
      linesUsed += 1
      if (linesUsed >= maxLines - 1) {
        line = `${line} ...`
        break
      }
    } else {
      line = testLine
    }
  }

  if (line) ctx.fillText(line, x, y)
  return y
}

function canvasToBlob(canvas) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png')
  })
}

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

export default function EventDetail({ event, showRegister = false, onRegister, isRegistered = false, isAdminView = false, onEdit, showEditRequest = false, onRequestEdit }) {
  if (!event) return null

  const title = (event.title || '').toLowerCase()
  const titleImage = TITLE_IMAGE_RULES.find((rule) =>
    rule.keywords.some((keyword) => title.includes(keyword))
  )?.image
  const img = event.imageUrl || titleImage || CATEGORY_IMAGES[event.category] || CATEGORY_IMAGES.Other
  const start = new Date(event.startDate)
  const end = new Date(event.endDate)
  const theme = CATEGORY_THEMES[event.category] || CATEGORY_THEMES.Other
  const isPaidEvent = Number(event.price || 0) > 0
  const accountName = event.paymentDetails?.accountName || event.organizerName || '-'
  const bankName = event.paymentDetails?.bankName || '-'
  const accountNumber = event.paymentDetails?.accountNumber || '-'

  const generatePosterBlob = useCallback(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1350
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    const title = event.title || 'Campus Event'

    const background = ctx.createLinearGradient(0, 0, 1080, 1350)
    background.addColorStop(0, '#76a9fa')
    background.addColorStop(0.48, '#7fb8ff')
    background.addColorStop(1, '#f6d04d')
    ctx.fillStyle = background
    ctx.fillRect(0, 0, 1080, 1350)

    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.beginPath()
    ctx.arc(880, 220, 220, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(170, 1070, 260, 0, Math.PI * 2)
    ctx.fill()

    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(0, 252)
    ctx.quadraticCurveTo(120, 270, 215, 266)
    ctx.quadraticCurveTo(460, 258, 540, 258)
    ctx.quadraticCurveTo(790, 258, 1080, 278)
    ctx.stroke()
    ctx.restore()

    try {
      const image = await loadImage(img)
      const imageHeight = 420
      const imageWidth = 760
      const scale = Math.max(imageWidth / image.width, imageHeight / image.height)
      const drawWidth = image.width * scale
      const drawHeight = image.height * scale
      const drawX = 160 + (imageWidth - drawWidth) / 2
      const drawY = 340 + (imageHeight - drawHeight) / 2
      roundRect(ctx, 160, 340, 760, 420, 36)
      ctx.save()
      ctx.clip()
      ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight)

      const overlay = ctx.createLinearGradient(0, 0, 0, 420)
      overlay.addColorStop(0, 'rgba(3, 7, 18, 0.06)')
      overlay.addColorStop(1, 'rgba(3, 7, 18, 0.28)')
      ctx.fillStyle = overlay
      ctx.fillRect(160, 340, 760, 420)
      ctx.restore()
    } catch {
      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      roundRect(ctx, 160, 340, 760, 420, 36)
      ctx.fill()
    }

    ctx.fillStyle = '#ffffff'
    ctx.font = '700 20px Arial'
    ctx.fillText('CampusMart', 108, 88)

    ctx.save()
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    roundRect(ctx, 108, 112, 150, 44, 22)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.font = '700 18px Arial'
    ctx.fillText(event.category || 'Event', 138, 140)
    ctx.restore()

    ctx.fillStyle = '#ffffff'
    ctx.font = '800 56px Arial'
    drawWrappedText(ctx, title, 108, 240, 860, 60, 2)

    ctx.fillStyle = 'rgba(255,255,255,0.94)'
    ctx.font = '500 24px Arial'
    drawWrappedText(ctx, event.description || '', 108, 290, 860, 34, 2)

    const infoCards = [
      ['Date', start.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })],
      ['Time', `${start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`],
      ['Venue', event.location?.venue || 'TBA'],
      ['Organizer', event.organizerName || 'CampusMart'],
      ['Price', event.price === 0 ? 'Free Entry' : `LKR ${Number(event.price).toLocaleString()}`],
      ['Capacity', `${event.registeredCount || 0} / ${event.capacity || 0}`],
    ]

    const startY = 790
    const cardWidth = 440
    const cardHeight = 110
    const gap = 24

    infoCards.forEach((item, index) => {
      const row = Math.floor(index / 2)
      const col = index % 2
      const x = 98 + col * (cardWidth + gap)
      const y = startY + row * (cardHeight + gap)

      ctx.save()
      ctx.shadowColor = 'rgba(15, 23, 42, 0.12)'
      ctx.shadowBlur = 18
      ctx.shadowOffsetY = 8
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      roundRect(ctx, x, y, cardWidth, cardHeight, 22)
      ctx.fill()
      ctx.restore()

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.04)'
      roundRect(ctx, x, y, cardWidth, cardHeight, 22)
      ctx.stroke()

      ctx.fillStyle = theme.primary
      roundRect(ctx, x + 18, y + 16, 62, 8, 4)
      ctx.fill()

      ctx.fillStyle = '#64748b'
      ctx.font = '700 13px Arial'
      ctx.fillText(item[0].toUpperCase(), x + 18, y + 44)

      ctx.fillStyle = '#0f172a'
      ctx.font = '700 22px Arial'
      drawWrappedText(ctx, item[1], x + 18, y + 75, cardWidth - 36, 26, 2)
    })

    ctx.save()
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)'
    ctx.shadowBlur = 22
    ctx.shadowOffsetY = 10
    ctx.fillStyle = theme.primary
    roundRect(ctx, 138, 1220, 804, 64, 32)
    ctx.fill()
    ctx.restore()

    ctx.fillStyle = '#ffffff'
    ctx.font = '700 24px Arial'
    ctx.fillText('Share this event on social media', 176, 1260)

    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.font = '500 16px Arial'
    ctx.fillText('Beautiful event poster ready to download and share', 176, 1290)

    return canvasToBlob(canvas)
  }, [event, img, start, end])

  const downloadEventPoster = useCallback(async () => {
    const blob = await generatePosterBlob()
    if (!blob) return

    const title = event.title || 'event'
    const fileName = `${title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-story.png`
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.download = fileName
    link.href = url
    link.click()
    URL.revokeObjectURL(url)
  }, [event.title, generatePosterBlob])

  const shareEventPoster = useCallback(async () => {
    const blob = await generatePosterBlob()
    if (!blob) return

    const title = event.title || 'Campus Event'
    const file = new File([blob], `${title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-story.png`, { type: 'image/png' })

    try {
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title,
          text: `Check out this approved event: ${title}`,
          files: [file],
        })
        return
      }

      if (navigator.share) {
        await navigator.share({
          title,
          text: `Check out this approved event: ${title}`,
          url: window.location.href,
        })
        return
      }
    } catch {
      return
    }

    await downloadEventPoster()
  }, [downloadEventPoster, event.title, generatePosterBlob])

  return (
    <div className="event-detail">
      <img src={img} alt={event.title} className="detail-hero" />
      <div className="detail-meta-row">
        {isRegistered ? (
          <span className="detail-registered-badge">Successfully Registered</span>
        ) : (
          <>
            <span className="detail-badge">{event.category}</span>
            <span className={`detail-status status-${event.status}`}>{event.status}</span>
          </>
        )}
      </div>
      <h2 className="detail-title">{event.title}</h2>
      <p className="detail-desc">{event.description}</p>

      <div className="detail-info-grid">
        <div className="detail-info-item">
          <div>
            <div className="info-label">Date</div>
            <div className="info-value">
              {start.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>
        </div>
        <div className="detail-info-item">
          <div>
            <div className="info-label">Time</div>
            <div className="info-value">
              {start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} -{' '}
              {end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
        </div>
        {event.location?.venue && (
          <div className="detail-info-item">
            <div>
              <div className="info-label">Venue</div>
              <div className="info-value">
                {event.location.venue}
                {event.location.city ? `, ${event.location.city}` : ''}
              </div>
            </div>
          </div>
        )}
        <div className="detail-info-item">
          <div>
            <div className="info-label">Organizer</div>
            <div className="info-value">{event.organizerName}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <div>
            <div className="info-label">Price</div>
            <div className="info-value">{event.price === 0 ? 'Free Entry' : `LKR ${event.price}`}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <div>
            <div className="info-label">Capacity</div>
            <div className="info-value">{event.registeredCount} / {event.capacity} registered</div>
          </div>
        </div>
      </div>

      {event.tags?.length > 0 && (
        <div className="detail-tags">
          {event.tags.map(t => <span key={t} className="detail-tag">#{t}</span>)}
        </div>
      )}

      {isPaidEvent && (
        <div className="detail-payment-box">
          <div className="detail-payment-title">Bank Payment Details</div>
          <div className="detail-payment-grid">
            <div>
              <div className="detail-payment-label">Bank</div>
              <div className="detail-payment-value">{bankName}</div>
            </div>
            <div>
              <div className="detail-payment-label">Account Number</div>
              <div className="detail-payment-value">{accountNumber}</div>
            </div>
            <div>
              <div className="detail-payment-label">Account User Name</div>
              <div className="detail-payment-value">{accountName}</div>
            </div>
          </div>
        </div>
      )}

      {(event.status === 'published' || showRegister || isAdminView || showEditRequest) && (
        <div className="detail-actions">
          {isAdminView ? (
            <button className="btn-edit-event" onClick={() => onEdit?.(event)}>
              Edit Event
            </button>
          ) : event.status === 'published' && (
            <>
              <button className="btn-download-event" onClick={downloadEventPoster}>
                Download Poster
              </button>
              <button className="btn-share-event" onClick={shareEventPoster}>
                Share
              </button>
            </>
          )}
          {showEditRequest && (
            <button className="btn-request-edit" onClick={() => onRequestEdit?.(event)}>
              Request Edit from Admin
            </button>
          )}
          {showRegister && (
            <button className="btn-register-event" onClick={() => onRegister?.(event)}>
              Register for Event
            </button>
          )}
        </div>
      )}
    </div>
  )
}