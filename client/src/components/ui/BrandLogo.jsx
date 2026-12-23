import { Sparkles } from 'lucide-react'

export default function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white shadow-md shadow-pink-500/25 ring-1 ring-white/40 transition hover:scale-105">
        <Sparkles className="h-5 w-5" />
      </div>
      {!compact && (
        <span className="font-display text-xl font-extrabold tracking-tight bg-gradient-to-r from-slate-900 via-pink-600 to-purple-700 bg-clip-text text-transparent">
          GramBlog
        </span>
      )}
    </div>
  )
}
