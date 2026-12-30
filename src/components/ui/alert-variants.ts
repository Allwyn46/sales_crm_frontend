import { cva } from 'class-variance-authority'

export const alertVariants = cva(
  'relative w-full rounded-2xl border p-4 text-body-regular [&>svg~*]:ps-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:start-4 [&>svg]:top-4',
  {
    variants: {
      variant: {
        default:
          'border-border-button-default bg-background-primary-default text-text-primary [&>svg]:text-foreground-icon-secondary',
        destructive:
          'border-border-error-default/40 bg-notification-error-background text-notification-error-foreground [&>svg]:text-notification-error-foreground',
        success:
          'border-border-button-default bg-notification-success-background text-notification-success-foreground [&>svg]:text-notification-success-foreground',
        warning:
          'border-border-button-default bg-status-yellow-background text-status-yellow-text [&>svg]:text-status-yellow-text',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)
