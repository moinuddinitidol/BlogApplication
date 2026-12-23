import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Pagination({ pageNumber, totalPages, hasPreviousPage, hasNextPage, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null

  return (
    <div className="flex items-center justify-center gap-3 pt-4">
      <button
        type="button"
        disabled={!hasPreviousPage}
        onClick={() => onPageChange(pageNumber - 1)}
        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" /> Prev
      </button>

      <span className="text-xs font-medium text-slate-500">
        Page <strong className="text-slate-900">{pageNumber}</strong> of{' '}
        <strong className="text-slate-900">{totalPages}</strong>
      </span>

      <button
        type="button"
        disabled={!hasNextPage}
        onClick={() => onPageChange(pageNumber + 1)}
        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}
