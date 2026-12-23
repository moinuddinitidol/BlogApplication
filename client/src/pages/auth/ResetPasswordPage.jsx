import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { authApi } from '../../api/authApi'
import { extractErrorMessage } from '../../api/client'
import Spinner from '../../components/ui/Spinner'

export default function ResetPasswordPage() {
  const location = useLocation()
  const [form, setForm] = useState({
    email: location.state?.email || '',
    token: location.state?.token || '',
    newPassword: '',
    confirmNewPassword: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (form.newPassword !== form.confirmNewPassword) {
      setError('New passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await authApi.resetPassword(form)
      setDone(true)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900">Reset password</h1>
      <p className="mt-1 text-sm text-slate-500">Enter your reset token and choose a strong new password.</p>

      {error && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {done ? (
        <div className="mt-5 space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Password reset successfully. You can now sign in with your new password.</span>
          </div>
          <Link
            to="/login"
            className="flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white"
          >
            Go to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-slate-700">Email</label>
            <input
              id="email"
              type="email"
              required
              value={form.email}
              onChange={update('email')}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-pink-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="token" className="block text-xs font-semibold text-slate-700">Reset Token</label>
            <textarea
              id="token"
              rows={2}
              required
              value={form.token}
              onChange={update('token')}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 font-mono text-xs outline-none focus:border-pink-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="newPassword" className="block text-xs font-semibold text-slate-700">New Password</label>
            <input
              id="newPassword"
              type="password"
              required
              minLength={8}
              value={form.newPassword}
              onChange={update('newPassword')}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-pink-500 focus:bg-white"
            />
          </div>
          <div>
            <label htmlFor="confirmNewPassword" className="block text-xs font-semibold text-slate-700">Confirm New Password</label>
            <input
              id="confirmNewPassword"
              type="password"
              required
              value={form.confirmNewPassword}
              onChange={update('confirmNewPassword')}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-pink-500 focus:bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {submitting && <Spinner size="sm" className="border-white/30 border-t-white" />}
            {submitting ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
      )}
    </div>
  )
}
