/**
 * White card on light-blue page — borderline border, optional hover lift.
 */
export default function Card({ children, className = '', hover = false, padding = 'p-6' }) {
  return (
    <div
      className={`rounded-2xl border border-borderline bg-surface shadow-md transition-all duration-300 ease-in-out ${padding} ${
        hover ? 'hover:scale-105 hover:shadow-lg' : ''
      } ${className}`}
    >
      {children}
    </div>
  )
}
