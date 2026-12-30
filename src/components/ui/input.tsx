import * as React from 'react'
import { cx } from '@/utils/cx'

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cx(
          'flex h-9 w-full rounded-2lg border border-border-button-default bg-background-tertiary-default px-3 py-1.5 text-body-regular text-text-primary shadow-2xs transition-[background-color,box-shadow,border-color] duration-150 file:border-0 file:bg-transparent file:text-body-medium placeholder:text-text-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:border-transparent disabled:cursor-not-allowed disabled:bg-input-disabled-background disabled:text-input-disabled-text',
          className,
        )}
        ref={ref}
        {...props}
      />
    )
  },
)
Input.displayName = 'Input'
