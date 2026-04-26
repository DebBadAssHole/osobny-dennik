type CategoryPillSize = 'sm' | 'md'

function hexToRgba(hex: string, alpha: number): string {
  const sanitized = hex.replace('#', '')
  const full = sanitized.length === 3 ? sanitized.split('').map((c) => c + c).join('') : sanitized
  const n = Number.parseInt(full, 16)
  if (Number.isNaN(n)) return `rgba(96,165,250,${alpha})`
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function CategoryPill({
  label,
  color,
  size = 'sm',
  showDot = true,
  className = '',
}: {
  label: string
  color?: string | null
  size?: CategoryPillSize
  showDot?: boolean
  className?: string
}) {
  const resolved = color ?? '#60a5fa'

  return (
    <span
      className={['category-pill', `category-pill-${size}`, className].join(' ').trim()}
      style={{
        background: hexToRgba(resolved, 0.2),
        color: resolved,
        border: `1px solid ${hexToRgba(resolved, 0.38)}`,
      }}
    >
      {showDot ? <span className="category-pill-dot" style={{ background: resolved }} /> : null}
      <span>{label}</span>
    </span>
  )
}
