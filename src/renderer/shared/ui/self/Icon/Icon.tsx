import { useId } from 'react'
import { getIconPath, type IconName } from '@/shared/model/icons.ts'
import { twMerge } from 'tailwind-merge'

export interface IconProps {
  name: IconName
  className?: string
  width?: number
  height?: number
  aspectRatio?: number
}

export function Icon({ name, className = '', width, height, aspectRatio = 1 }: IconProps) {
  const finalWidth = width ?? (height ? height * aspectRatio : 24)
  const finalHeight = height ?? (width ? width / aspectRatio : 24)

  return (
    <MaskedIcon
      src={getIconPath(name)}
      label={name}
      className={className}
      width={finalWidth}
      height={finalHeight}
    />
  )
}

interface MaskedIconProps {
  src: string
  label: string
  width: number
  height: number
  className?: string
}

export function MaskedIcon({ src, label, width, height, className }: MaskedIconProps) {
  const maskId = useId()

  // SVG images load from file:// in packaged Electron. Only their alpha defines the shape.
  return (
    <svg
      role="img"
      aria-label={label}
      className={twMerge('shrink-0 max-w-none', className)}
      width={width}
      height={height}
    >
      <defs>
        <mask id={maskId} style={{ maskType: 'alpha' }}>
          <image href={src} width="100%" height="100%" />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill="currentColor" mask={`url(#${maskId})`} />
    </svg>
  )
}
