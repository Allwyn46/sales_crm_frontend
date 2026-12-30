import { cva } from 'class-variance-authority'
import { CHIP_COLORS } from '@/components/base/badges/chip'

export const badgeVariants = cva(
  'inline-flex items-center rounded-md border border-transparent px-2 py-0.5 text-caption-1-semibold transition-colors',
  {
    variants: {
      variant: {
        default: CHIP_COLORS.orange,
        secondary: CHIP_COLORS.neutral,
        success: CHIP_COLORS.lime,
        warning: CHIP_COLORS.yellow,
        destructive: CHIP_COLORS.rose,
        outline: 'border-border-button-default text-text-secondary bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)
