import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  label?: string
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-10 w-10',
}

export function Spinner({ size = 'md', className, label }: SpinnerProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 p-4" role="status">
      <Loader2 className={cn('animate-spin text-blue-600 dark:text-blue-400', sizeClasses[size], className)} />
      {label && <p className="text-sm text-zinc-500 dark:text-zinc-400">{label}</p>}
      <span className="sr-only">Loading...</span>
    </div>
  )
}
