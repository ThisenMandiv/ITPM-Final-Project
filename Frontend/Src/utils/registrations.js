const REGISTRATIONS_KEY = 'student_market_event_registrations'

export function readRegistrations() {
  try {
    const raw = localStorage.getItem(REGISTRATIONS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function getRegistrationCountMap(registrations = []) {
  return registrations.reduce((map, item) => {
    const eventId = item?.eventId
    if (!eventId) return map
    map[eventId] = (map[eventId] || 0) + 1
    return map
  }, {})
}

export function applyLocalRegistrationCounts(events = [], registrations = []) {
  const countMap = getRegistrationCountMap(registrations)
  return events.map((event) => {
    const localCount = countMap[event?._id] || 0
    const backendCount = Number(event?.registeredCount || 0)
    return {
      ...event,
      registeredCount: Math.max(backendCount, localCount),
    }
  })
}

export function isUserRegisteredForEvent(eventId, username, registrations = []) {
  const normalizedUser = (username || '').trim().toLowerCase()
  if (!eventId || !normalizedUser) return false

  return registrations.some((item) => (
    item?.eventId === eventId
    && (item?.studentId || '').trim().toLowerCase() === normalizedUser
  ))
}
