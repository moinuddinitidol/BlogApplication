import { useEffect, useState } from 'react'
import axios from 'axios'
import { CheckCircle2, Layers, Server, XCircle } from 'lucide-react'
import { API_BASE_URL } from '../api/config'
import Spinner from '../components/ui/Spinner'

export default function HomePlaceholderPage() {
  const [status, setStatus] = useState('checking')

  useEffect(() => {
    let active = true
    axios
      .get(`${API_BASE_URL}/health`, { timeout: 5000 })
      .then(() => active && setStatus('online'))
      .catch(() => active && setStatus('offline'))

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-600">
          <Layers className="h-3.5 w-3.5" />
          Phase 1 Complete — Design System & App Shell
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Welcome to GramBlog
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
          The React + Vite + Tailwind CSS foundation is ready and configured to talk to both your
          HTTP (<code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">http://localhost:5028</code>) and
          HTTPS (<code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">https://localhost:7097</code>) API profiles.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5">
          <Server className="h-5 w-5 text-slate-500" />
          <div className="flex-1 min-w-[200px]">
            <p className="text-xs font-medium text-slate-500">Active API Origin</p>
            <p className="text-sm font-semibold text-slate-900">{API_BASE_URL}</p>
          </div>
          {status === 'checking' && (
            <span className="inline-flex items-center gap-2 rounded-full bg-slate-200 px-3 py-1 text-xs font-medium text-slate-700">
              <Spinner size="sm" /> Checking...
            </span>
          )}
          {status === 'online' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-4 w-4" /> API Healthy
            </span>
          )}
          {status === 'offline' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
              <XCircle className="h-4 w-4" /> API Offline
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Run with HTTP (default)</h2>
          <code className="mt-2 block rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-100">
            npm run dev
          </code>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Run with HTTPS</h2>
          <code className="mt-2 block rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-100">
            npm run dev -- --mode https
          </code>
        </div>
      </div>
    </div>
  )
}
