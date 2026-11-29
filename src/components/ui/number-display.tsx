import NumberFlow, { type NumberFlowProps } from '@number-flow/react'

export interface NumberDisplayProps extends NumberFlowProps {
  prefix?: string
  suffix?: string
}

export function NumberDisplay({
  value,
  prefix,
  suffix,
  format,
  className,
  ...props
}: NumberDisplayProps) {
  return (
    <span className="inline-flex items-center font-mono">
      {prefix && <span className="mr-0.5">{prefix}</span>}
      <NumberFlow
        value={value}
        format={format}
        className={className}
        {...props}
      />
      {suffix && <span className="ml-0.5">{suffix}</span>}
    </span>
  )
}

export default NumberFlow
export { NumberFlow }
