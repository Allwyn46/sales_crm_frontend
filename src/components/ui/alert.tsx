import * as React from 'react'
import type { VariantProps } from 'class-variance-authority'
import {
  RiCheckboxCircleFill,
  RiErrorWarningFill,
  RiInformationFill,
} from '@remixicon/react'
import { cx } from '@/utils/cx'
import { alertVariants } from './alert-variants'

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  icon?: boolean
}

export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant, icon = true, children, ...props }, ref) => {
    return (
      <div ref={ref} role="alert" className={cx(alertVariants({ variant }), className)} {...props}>
        {icon && variant === 'destructive' && <RiErrorWarningFill className="size-4" aria-hidden />}
        {icon && variant === 'success' && <RiCheckboxCircleFill className="size-4" aria-hidden />}
        {icon && variant === 'warning' && <RiErrorWarningFill className="size-4" aria-hidden />}
        {icon && (variant === 'default' || !variant) && <RiInformationFill className="size-4" aria-hidden />}
        {children}
      </div>
    )
  },
)
Alert.displayName = 'Alert'

export const AlertTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h5 ref={ref} className={cx('mb-1 text-body-medium leading-none tracking-tight', className)} {...props} />
  ),
)
AlertTitle.displayName = 'AlertTitle'

export const AlertDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cx('text-body-2-regular opacity-90 [&_p]:leading-relaxed', className)} {...props} />
  ),
)
AlertDescription.displayName = 'AlertDescription'
