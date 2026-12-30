import * as React from 'react'
import type { VariantProps } from 'class-variance-authority'
import {
  Button as BoardButton,
  type ButtonProps as BoardButtonProps,
} from '@/components/base/buttons/button'
import { SpinnerGlyph } from '@/components/base/spinner/spinner'
import { cx } from '@/utils/cx'
import { buttonVariants } from './button-variants'

const VARIANT_MAP: Record<
  NonNullable<VariantProps<typeof buttonVariants>['variant']>,
  NonNullable<BoardButtonProps['variant']>
> = {
  default: 'primary',
  destructive: 'danger',
  outline: 'secondary',
  secondary: 'secondary',
  ghost: 'ghost',
  brandSubtle: 'ghost',
  link: 'ghost',
}

const SIZE_MAP: Record<
  NonNullable<VariantProps<typeof buttonVariants>['size']>,
  { size: NonNullable<BoardButtonProps['size']>; iconOnly?: boolean; extra?: string }
> = {
  default: { size: 'medium' },
  sm: { size: 'small' },
  xs: { size: 'xs' },
  lg: { size: 'medium', extra: 'h-10 px-4' },
  icon: { size: 'medium', iconOnly: true },
  iconSm: { size: 'small', iconOnly: true },
  iconXs: { size: 'xs', iconOnly: true },
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean
}

function LoadingIcon({ className }: { className?: string }) {
  return <SpinnerGlyph size="xs" className={cx('text-current', className)} />
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', isLoading, children, disabled, ...props }, ref) => {
    const mappedVariant = VARIANT_MAP[variant ?? 'default']
    const mappedSize = SIZE_MAP[size ?? 'default']
    const isLink = variant === 'link'

    return (
      <BoardButton
        ref={ref}
        variant={mappedVariant}
        size={mappedSize.size}
        leadingIcon={isLoading ? LoadingIcon : undefined}
        disabled={disabled || isLoading}
        className={cx(
          mappedSize.iconOnly &&
            (size === 'icon' ? 'w-9 px-0' : size === 'iconSm' ? 'size-8 px-0' : 'size-6 px-0'),
          mappedSize.extra,
          isLink && 'bg-transparent hover:bg-transparent active:bg-transparent underline-offset-4 hover:underline',
          className,
        )}
        {...props}
      >
        {children}
      </BoardButton>
    )
  },
)
Button.displayName = 'Button'
