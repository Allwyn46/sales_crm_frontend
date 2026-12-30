import * as React from 'react'
import { Heading as AriaHeading } from 'react-aria-components'
import { Modal } from '@/components/base/modal/modal'
import { CloseButton } from '@/components/base/buttons/close-button'
import { cx } from '@/utils/cx'

export interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

export function Dialog({ open, onOpenChange, children }: DialogProps) {
  return (
    <Modal isOpen={open} onOpenChange={onOpenChange} size="lg" className="p-0 gap-0">
      {children}
    </Modal>
  )
}

export const DialogContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { onClose?: () => void }
>(({ className, children, onClose, ...props }, ref) => (
  <div
    ref={ref}
    className={cx(
      'relative w-full max-h-[85vh] overflow-y-auto p-6 text-text-primary',
      className,
    )}
    {...props}
  >
    {onClose && (
      <CloseButton
        size="sm"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute right-4 top-4"
      />
    )}
    {children}
  </div>
))
DialogContent.displayName = 'DialogContent'

export const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cx('flex flex-col space-y-1.5 text-center sm:text-left mb-4', className)}
    {...props}
  />
)
DialogHeader.displayName = 'DialogHeader'

export const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cx(
      'flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 mt-6 gap-2',
      className,
    )}
    {...props}
  />
)
DialogFooter.displayName = 'DialogFooter'

export const DialogTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, children, ...props }, ref) => (
  <AriaHeading
    slot="title"
    ref={ref}
    className={cx('text-title-3-semibold text-text-primary leading-none tracking-tight', className)}
    {...props}
  >
    {children}
  </AriaHeading>
))
DialogTitle.displayName = 'DialogTitle'

export const DialogDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cx('text-body-regular text-text-secondary', className)}
    {...props}
  />
))
DialogDescription.displayName = 'DialogDescription'
