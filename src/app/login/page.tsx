'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Nav, Header } from '@/components/Nav'
import { db } from '@/lib/db'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      setError('Please enter your email')
      return
    }

    setLoading(true)
    setError('')

    try {
      // Try to get user, create if not exists
      let user = await db.getUser(email).catch(() => null)
      if (!user) {
        user = await db.createUser(email)
      }
      
      // Store in localStorage for session
      localStorage.setItem('acecards_user', JSON.stringify(user))
      setLoading(false)
      
      // Redirect to homepage using window to ensure it works
      window.location.href = '/'
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen pb-24">
      <Header title="Login" showBack />
      
      <div className="max-w-md mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-surface rounded-2xl border border-border p-8"
        >
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-accent/10 flex items-center justify-center">
              <svg className="w-8 h-8 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m0 0l-7 7-7-7M13 13v10a1 1 0 01-1 1h-3m-1 1v-4a1 1 0 011-1h2a1 1 0 011 1v4m-4 0h4" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-text">Welcome Back</h1>
            <p className="text-textsecondary mt-2">Enter your email to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-textsecondary mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 bg-surfaceelevated rounded-xl border border-border text-text placeholder:text-textsecondary focus:outline-none focus:border-accent/50 transition-colors"
              />
            </div>

            {error && (
              <p className="text-sm text-error">{error}</p>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="w-full py-4 bg-accent text-white rounded-xl font-medium hover:bg-accent/90 transition-colors disabled:opacity-50"
            >
              {loading ? 'Logging in...' : 'Continue'}
            </motion.button>
          </form>

          <p className="text-center text-sm text-textsecondary mt-6">
            No account needed - we'll create one automatically
          </p>
        </motion.div>
      </div>

      <Nav />
    </main>
  )
}