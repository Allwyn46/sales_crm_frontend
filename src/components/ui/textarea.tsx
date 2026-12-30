import * as React from 'react'
import { cx } from '@/utils/cx'

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cx(
          'flex min-h-[80px] w-full rounded-2lg border border-border-button-default bg-background-tertiary-default px-3 py-2 text-body-regular text-text-primary shadow-2xs transition-[background-color,box-shadow,border-color] duration-150 placeholder:text-text-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:border-transparent disabled:cursor-not-allowed disabled:bg-input-disabled-background disabled:text-input-disabled-text',
          className,
        )}
        ref={ref}
        {...props}
      />
    )
  },
)
Textarea.displayName = 'Textarea'
