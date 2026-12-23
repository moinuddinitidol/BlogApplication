import { useState } from 'react'
import { AlertCircle, CheckCircle2, Flag } from 'lucide-react'
import { adminApi } from '../../api/adminApi'
import { extractErrorMessage } from '../../api/client'
import Modal from './Modal'
import Spinner from './Spinner'

// Matches BlogApplication.Domain.Enums.ReportTargetType
// Post = 1, Comment = 2, User = 3
export default function ReportModal({ isOpen, onClose, targetType, targetId, targetLabel = 'content' }) {
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleClose = () => {
    setReason('')
    setError('')
    setSubmitted(false)
    onClose?.()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await adminApi.createReport({
        targetType,
        targetId,
        reason: reason.trim(),
      })
      setSubmitted(true)
    } catch (err) {
      setError(extractErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={`Report ${targetLabel}`}>
      {submitted ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-slate-800">
            Thank you. Your report has been submitted for moderator review.
          </p>
          <button
            type="button"
            onClick={handleClose}
            className="w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div>
            <label htmlFor="reportReason" className="block text-xs font-semibold text-slate-700">
              Reason for reporting
            </label>
            <textarea
              id="reportReason"
              rows={4}
              required
              maxLength={1000}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this content violates community guidelines..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-pink-500 focus:bg-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !reason.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {submitting ? <Spinner size="sm" className="border-white/30 border-t-white" /> : <Flag className="h-3.5 w-3.5" />}
              Submit Report
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}
