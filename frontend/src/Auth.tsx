
import { useState } from 'react'
import { supabase } from './supabaseClient'
import './Auth.css'

interface AuthProps {
  onLoginSuccess: () => void
}

function Auth({ onLoginSuccess }: AuthProps) {
  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setIsError(false)

    if (isRegister && password !== confirmPassword) {
      setMessage('Passwords do not match.')
      setIsError(true)
      return
    }

    if (password.length < 6) {
      setMessage('Password must contain at least 6 characters.')
      setIsError(true)
      return
    }

    setLoading(true)

    try {
      if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        })

        if (error) throw error

        if (data.session) {
          onLoginSuccess()
        } else {
          setMessage('Registration successful! Please check your email to confirm your account.')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error

        onLoginSuccess()
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong.'
      )
      setIsError(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-glow auth-glow-one" />
      <div className="auth-glow auth-glow-two" />

      <section className="auth-card">
        <div className="auth-brand">
          <span className="auth-logo">🌦️</span>
          <h1>WeatherVerse</h1>
          <p>Discover your world, one forecast at a time.</p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={!isRegister ? 'active' : ''}
            onClick={() => {
              setIsRegister(false)
              setMessage('')
            }}
          >
            Login
          </button>

          <button
            type="button"
            className={isRegister ? 'active' : ''}
            onClick={() => {
              setIsRegister(true)
              setMessage('')
            }}
          >
            Register
          </button>
        </div>

        <h2>{isRegister ? 'Create your account' : 'Welcome back!'}</h2>
        <p className="auth-description">
          {isRegister
            ? 'Sign up to start your WeatherVerse journey.'
            : 'Login to explore your personal weather dashboard.'}
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="auth-email">Email address</label>
          <input
            id="auth-email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={6}
          />

          {isRegister && (
            <>
              <label htmlFor="auth-confirm-password">Confirm password</label>
              <input
                id="auth-confirm-password"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </>
          )}

          {message && (
            <p className={isError ? 'auth-message error' : 'auth-message success'}>
              {message}
            </p>
          )}

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : isRegister
                ? 'Create Account'
                : 'Login'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}
          {' '}
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister)
              setMessage('')
            }}
          >
            {isRegister ? 'Login' : 'Register'}
          </button>
        </p>

        <p className="auth-footer">Powered by WeatherVerse 🌤️</p>
      </section>
    </main>
  )
}

export default Auth
