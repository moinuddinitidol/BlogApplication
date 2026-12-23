import { resolveMediaUrl } from '../../api/config'
import { getInitials } from '../../utils/formatters'

export default function Avatar({ src, name, size = 'md', className = '' }) {
  const sizes = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-9 w-9 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-20 w-20 text-xl',
    xl: 'h-24 w-24 text-2xl',
  }

  const sizeClass = sizes[size] || sizes.md

  if (src) {
    return (
      <img
        src={resolveMediaUrl(src)}
        alt={name || 'User avatar'}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-1 ring-slate-200 ${className}`}
      />
    )
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-pink-500 to-purple-600 font-bold text-white ${className}`}
      aria-label={name || 'User avatar'}
    >
      {getInitials(name)}
    </div>
  )
}
