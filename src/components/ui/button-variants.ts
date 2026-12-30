import { cva } from 'class-variance-authority'
import { buttonStyles } from '@/components/base/buttons/button'

export const buttonVariants = cva(buttonStyles.base, {
  variants: {
    variant: {
      default: buttonStyles.variant.primary,
      destructive: buttonStyles.variant.danger,
      outline: buttonStyles.variant.secondary,
      secondary: buttonStyles.variant.secondary,
      ghost: buttonStyles.variant.ghost,
      brandSubtle: buttonStyles.variant.ghost,
      link: 'text-accent-500 underline-offset-4 hover:underline',
    },
    size: {
      default: buttonStyles.size.medium,
      sm: buttonStyles.size.small,
      xs: buttonStyles.size.xs,
      lg: 'h-10 rounded-2lg px-4 text-body-medium',
      icon: 'size-9 p-0 rounded-2lg',
      iconSm: 'size-8 p-0 rounded-lg',
      iconXs: 'size-6 p-0 rounded-sm',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
})
