import * as React from 'react'
import { ChevronDownSmall } from '@/components/foundations/icons/chevrons'
import { cx } from '@/utils/cx'

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  containerClassName?: string
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, containerClassName, children, ...props }, ref) => {
    const hasExplicitWidth = /\bw-(?!full\b)\S+/.test(className || '')
    const defaultContainerClass = hasExplicitWidth ? 'w-auto' : 'w-full'

    return (
      <div className={cx('relative', defaultContainerClass, containerClassName)}>
        <select
          className={cx(
            'flex h-9 w-full cursor-pointer appearance-none rounded-2lg border border-border-button-default bg-background-primary-default px-2.5 py-1.5 pe-8 text-body-medium text-text-primary shadow-xs transition-[background-color,border-color,box-shadow] duration-200 hover:bg-background-primary-hover hover:border-border-button-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-background-primary-disabled disabled:text-text-tertiary',
            className,
          )}
          ref={ref}
          {...props}
        >
          {children}
        </select>
        <ChevronDownSmall className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 size-4 text-text-secondary" />
      </div>
    )
  },
)
Select.displayName = 'Select'
