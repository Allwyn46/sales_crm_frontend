import * as React from 'react'
import { cx } from '@/utils/cx'

export type LabelProps = React.LabelHTMLAttributes<HTMLLabelElement>

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, ...props }, ref) => {
    return (
      <label
        ref={ref}
        className={cx(
          'text-body-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-text-primary',
          className,
        )}
        {...props}
      />
    )
  },
)
Label.displayName = 'Label'
