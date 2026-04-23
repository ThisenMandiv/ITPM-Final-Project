import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { isEnglishName, isValidStudentId } from '../utils/validators'
import './AuthPage.css'

export default function AuthPage({ mode = 'login' }) {
  const navigate = useNavigate()
  const isLogin = mode === 'login'
  const {
    loginAsAdmin,
    loginAsStudent,
    registerStudentProfile,
    registerStudentAccount,
    authenticateStudent,
  } = useAuth()

  const [form, setForm] = useState({ name: '', idNumber: '', password: '' })
  const [errors, setErrors] = useState({})
  const [showPass, setShowPass] = useState(false)

  const set = (k, v) => {
    setForm(f => ({ ...f, [k]: v }))
    setErrors(e => ({ ...e, [k]: '' }))
  }

  const passwordStrength = (p) => {
    if (!p) return null
    let score = 0
    if (p.length >= 8)          score++
    if (/[A-Z]/.test(p))        score++
    if (/[^A-Za-z0-9]/.test(p)) score++
    if (/[0-9]/.test(p))        score++
    if (score <= 1) return { label: 'Weak',   color: '#ef4444', width: '25%' }
    if (score === 2) return { label: 'Fair',   color: '#f59e0b', width: '50%' }
    if (score === 3) return { label: 'Good',   color: '#3b82f6', width: '75%' }
    return                       { label: 'Strong', color: '#10b981', width: '100%' }
  }

  const validate = () => {
    const e = {}

    if (isLogin) {
      const username = form.idNumber.trim()

      if (!username) {
        e.email = 'Please use your username or student ID.'
      }

      if (!form.password) {
        e.password = 'Password is required'
      }

      if (username) {
        const isAdminUser = username.toLowerCase() === 'admin'
        const adminPassword = form.password.trim()

        if (isAdminUser && adminPassword && adminPassword !== 'Admin123') {
          e.password = 'Invalid admin password'
        }
      }

      return e
    }

    if (!form.name.trim())
      e.name = 'Full name is required'
    else if (!isEnglishName(form.name))
      e.name = 'Name should be English letters only'

    if (!form.idNumber.trim())
      e.idNumber = 'ID number is required'
    else if (!isValidStudentId(form.idNumber))
      e.idNumber = 'invalid id number'

    if (!form.password)
      e.password = 'Password is required'
    else if (form.password.length < 8)
      e.password = 'Password must be at least 8 characters'
    else if (!/[A-Z]/.test(form.password))
      e.password = 'Include at least one uppercase letter'
    else if (!/[^A-Za-z0-9]/.test(form.password))
      e.password = 'Include at least one symbol (e.g. @, #, !)'

    return e
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    if (isLogin) {
      const username = form.idNumber.trim()
      if (username.toLowerCase() === 'admin') {
        loginAsAdmin()
        navigate('/manage')
        return
      }

      const account = authenticateStudent(username, form.password)
      if (!account) {
        setErrors({
          password: 'Invalid username/student ID or password',
        })
        return
      }

      loginAsStudent(account.studentId, account.username)
      navigate('/events')
      return
    }

    registerStudentAccount({
      studentId: form.idNumber.trim(),
      username: form.name.trim(),
      password: form.password,
    })
    registerStudentProfile(form.idNumber.trim(), form.name.trim())
    loginAsStudent(form.idNumber.trim(), form.name.trim())
    navigate('/events')
  }


  const strength = !isLogin ? passwordStrength(form.password) : null

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">🎓</div>
        <h2 className="auth-title">{isLogin ? 'Welcome back' : 'Create account'}</h2>
        <p className="auth-sub">{isLogin ? 'Sign in to manage your events' : 'Join CampusMart'}</p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>

          {!isLogin && (
            <div className="auth-field">
              <label>Full Name *</label>
              <input
                type="text"
                placeholder="e.g. Kamal Perera"
                value={form.name}
                onChange={e => set('name', e.target.value)}
                className={errors.name ? 'input-err' : ''}
              />
              {errors.name && <span className="auth-error">⚠ {errors.name}</span>}
            </div>
          )}

          <div className="auth-field">
            <label>{isLogin ? 'Username / Student ID *' : 'ID Number *'}</label>
            <input
              type="text"
              placeholder={isLogin ? 'Enter username/student ID' : 'e.g. IT23282490'}
              value={form.idNumber}
              onChange={e => set('idNumber', e.target.value)}
              className={(errors.email || errors.idNumber) ? 'input-err' : ''}
            />
            {(errors.email || errors.idNumber) && <span className="auth-error">⚠ {errors.email || errors.idNumber}</span>}
          </div>

          <div className="auth-field">
            <label>Password *</label>
            <div className="pass-wrap">
              <input
                type={showPass ? 'text' : 'password'}
                placeholder={isLogin ? 'Enter password' : 'Min 8 chars, 1 uppercase, 1 number'}
                value={form.password}
                onChange={e => set('password', e.target.value)}
                className={errors.password ? 'input-err' : ''}
              />
              <button
                type="button"
                className="pass-toggle"
                onClick={() => setShowPass(s => !s)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                title={showPass ? 'Hide password' : 'Show password'}
              >
                {showPass ? (
                  <svg viewBox="0 0 24 24" className="eye-svg" aria-hidden="true">
                    <path d="M1.5 12s3.8-6.5 10.5-6.5S22.5 12 22.5 12s-3.8 6.5-10.5 6.5S1.5 12 1.5 12Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="eye-svg" aria-hidden="true">
                    <path d="M1.5 12s3.8-6.5 10.5-6.5S22.5 12 22.5 12s-3.8 6.5-10.5 6.5S1.5 12 1.5 12Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8"/>
                    <path d="M4 20 20 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                  </svg>
                )}
              </button>
            </div>
            {!isLogin && strength && (
              <div className="strength-bar">
                <div className="strength-track">
                  <div className="strength-fill" style={{ width: strength.width, background: strength.color }} />
                </div>
                <span className="strength-label" style={{ color: strength.color }}>{strength.label}</span>
              </div>
            )}
            {errors.password && <span className="auth-error">⚠ {errors.password}</span>}
          </div>

          {isLogin && (
            <button
              type="button"
              className="forgot-link"
              onClick={() => navigate('/forgot-password')}
            >
              Forgot password?
            </button>
          )}

          <button type="submit" className="auth-submit">
            {isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <button className="auth-link" onClick={() => navigate(isLogin ? '/signup' : '/login')}>
            {isLogin ? 'Sign Up' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  )
}
