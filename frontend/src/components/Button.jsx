/**
 * Sky primary + secondary actions — scale hover per design system.
 */
export default function Button({
  children,
  variant = 'primary',
  className = '',
  disabled,
  type = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-300 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50'
  const variants = {
    primary:
      'bg-primary text-white shadow-md hover:scale-105 hover:bg-sky-500 hover:shadow-lg active:scale-100',
    secondary:
      'border border-borderline bg-surface text-accent shadow-sm hover:scale-105 hover:border-primary/40 hover:bg-page hover:shadow-md',
    ghost: 'text-slate-600 hover:bg-page hover:text-accent',
    danger: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
  }
  return (
    <button type={type} disabled={disabled} className={`${base} ${variants[variant] || variants.primary} ${className}`} {...props}>
      {children}
    </button>
  )
}
