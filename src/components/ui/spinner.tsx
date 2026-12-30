import { Spinner as BoardSpinner, type SpinnerSize } from '@/components/base/spinner/spinner'
import { cx } from '@/utils/cx'

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  label?: string
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg', SpinnerSize> = {
  sm: 'sm',
  md: 'md',
  lg: 'xl',
}

export function Spinner({ size = 'md', className, label }: SpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 p-4" role="status">
      <BoardSpinner size={SIZE_MAP[size]} className={cx('text-accent-500', className)} aria-label={label || 'Loading'} />
      {label && <p className="text-body-2-regular text-text-secondary">{label}</p>}
    </div>
  )
}
