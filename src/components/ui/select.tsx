import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  containerClassName?: string
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, containerClassName, children, ...props }, ref) => {
    // If an explicit width (e.g. w-36, w-32, w-auto) is provided in className, default container to w-auto
    const hasExplicitWidth = /\bw-(?!full\b)\S+/.test(className || '')
    const defaultContainerClass = hasExplicitWidth ? 'w-auto' : 'w-full'

    return (
      <div className={cn('relative', defaultContainerClass, containerClassName)}>
        <select
          className={cn(
            'flex h-9 w-full appearance-none rounded-md border border-zinc-300 bg-white px-3 py-1 pr-8 text-sm shadow-sm transition-colors placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-transparent disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100',
            className,
          )}
          ref={ref}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 dark:text-zinc-500" />
      </div>
    )
  },
)
Select.displayName = 'Select'
