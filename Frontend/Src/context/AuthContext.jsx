import React, { createContext, useContext, useMemo, useState } from 'react'

const AUTH_KEY = 'student_market_auth'
const STUDENT_PROFILES_KEY = 'student_market_student_profiles'
const STUDENT_ACCOUNTS_KEY = 'student_market_student_accounts'
const STUDENT_ID_RE = /^[A-Za-z]{2}\d+$/

const AuthContext = createContext(null)

const normalizeStudentKey = (value) => value?.trim().toLowerCase() || ''

const toDisplayName = (value) => {
  const text = value?.trim()
  if (!text) return ''
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

function readStoredProfiles() {
  try {
    const raw = localStorage.getItem(STUDENT_PROFILES_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return {}
    return parsed
  } catch {
    return {}
  }
}

function readStoredAccounts() {
  try {
    const raw = localStorage.getItem(STUDENT_ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
  } catch {
    return []
  }
}

function saveStoredAccounts(accounts) {
  localStorage.setItem(STUDENT_ACCOUNTS_KEY, JSON.stringify(accounts))
}

function readStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.role || !parsed?.username) return null
    if (parsed.role === 'student' && !parsed.displayName) {
      const profiles = readStoredProfiles()
      const normalizedUsername = normalizeStudentKey(parsed.username)
      return {
        ...parsed,
        displayName: profiles?.[normalizedUsername] || toDisplayName(parsed.username) || 'Student',
      }
    }
    return parsed
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredAuth)

  const resolveStudentIdFromIdentifier = (identifier) => {
    const text = identifier?.trim()
    if (!text) return null
    if (STUDENT_ID_RE.test(text)) return text

    const normalized = normalizeStudentKey(text)
    const profiles = readStoredProfiles()
    const profileEntry = Object.entries(profiles).find(([, displayName]) => (
      normalizeStudentKey(displayName) === normalized
    ))

    if (profileEntry?.[0]) {
      return profileEntry[0]
    }

    return null
  }

  const findStudentAccount = (identifier) => {
    const key = normalizeStudentKey(identifier)
    if (!key) return null
    const accounts = readStoredAccounts()
    return (
      accounts.find((account) => normalizeStudentKey(account.studentId) === key)
      || accounts.find((account) => normalizeStudentKey(account.username) === key)
      || null
    )
  }

  const saveStudentProfile = (studentId, displayName) => {
    const id = normalizeStudentKey(studentId)
    const name = toDisplayName(displayName)
    if (!id || !name) return
    const profiles = readStoredProfiles()
    profiles[id] = name
    localStorage.setItem(STUDENT_PROFILES_KEY, JSON.stringify(profiles))
  }

  const getStudentDisplayName = (studentId) => {
    const id = normalizeStudentKey(studentId)
    if (!id) return null
    const profiles = readStoredProfiles()
    return profiles?.[id] || null
  }

  const persist = (nextUser) => {
    setUser(nextUser)
    if (!nextUser) {
      localStorage.removeItem(AUTH_KEY)
      return
    }
    localStorage.setItem(AUTH_KEY, JSON.stringify(nextUser))
  }

  const loginAsAdmin = () => {
    persist({ role: 'admin', username: 'admin' })
  }

  const loginAsStudent = (studentId, displayName) => {
    const resolvedDisplayName =
      toDisplayName(displayName) || getStudentDisplayName(studentId) || toDisplayName(studentId) || 'Student'

    const nextUser = {
      role: 'student',
      username: studentId,
      displayName: resolvedDisplayName,
    }
    persist(nextUser)
  }

  const registerStudentProfile = (studentId, displayName) => {
    saveStudentProfile(studentId, displayName)
  }

  const registerStudentAccount = ({ studentId, username, password }) => {
    const normalizedId = normalizeStudentKey(studentId)
    const normalizedUsername = toDisplayName(username)
    const normalizedPassword = password?.trim()

    if (!normalizedId || !normalizedUsername || !normalizedPassword) {
      return false
    }

    const accounts = readStoredAccounts()
    const nextAccount = {
      studentId: studentId.trim(),
      username: normalizedUsername,
      password: normalizedPassword,
    }

    const existingIndex = accounts.findIndex(
      (account) => normalizeStudentKey(account.studentId) === normalizedId,
    )

    if (existingIndex >= 0) {
      accounts[existingIndex] = nextAccount
    } else {
      accounts.push(nextAccount)
    }

    saveStoredAccounts(accounts)
    saveStudentProfile(studentId, normalizedUsername)
    return true
  }

  const validateStudentCredentials = (identifier, password) => {
    const account = findStudentAccount(identifier)
    if (!account) return null
    if ((account.password || '').trim() !== (password || '').trim()) return null
    return account
  }

  const authenticateStudent = (identifier, password) => {
    const account = validateStudentCredentials(identifier, password)
    if (account) return account

    const studentId = resolveStudentIdFromIdentifier(identifier)
    if (!studentId || !(password || '').trim()) {
      return null
    }

    const profileName = getStudentDisplayName(studentId)
    const username = profileName || toDisplayName(identifier) || studentId

    registerStudentAccount({
      studentId,
      username,
      password: (password || '').trim(),
    })

    return findStudentAccount(studentId)
  }

  const resetStudentPassword = ({ username, studentId, newPassword }) => {
    const targetUsername = normalizeStudentKey(username)
    const targetStudentId = normalizeStudentKey(studentId)
    const nextPassword = newPassword?.trim()

    if (!targetUsername || !targetStudentId || !nextPassword) return { ok: false }

    const accounts = readStoredAccounts()
    const index = accounts.findIndex((account) => (
      normalizeStudentKey(account.studentId) === targetStudentId
      && normalizeStudentKey(account.username) === targetUsername
    ))

    if (index < 0) {
      return { ok: false, message: 'Account not found for this username and student ID.' }
    }

    accounts[index] = {
      ...accounts[index],
      password: nextPassword,
    }
    saveStoredAccounts(accounts)

    return { ok: true }
  }

  const logout = () => {
    persist(null)
  }

  const value = useMemo(() => ({
    user,
    role: user?.role || null,
    isLoggedIn: Boolean(user),
    isAdmin: user?.role === 'admin',
    isStudent: user?.role === 'student',
    loginAsAdmin,
    loginAsStudent,
    registerStudentProfile,
    registerStudentAccount,
    validateStudentCredentials,
    authenticateStudent,
    resetStudentPassword,
    logout,
  }), [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}
