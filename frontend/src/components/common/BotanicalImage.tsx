import type { ReactNode } from 'react'
import { useScrollReveal } from '../../hooks/useScrollReveal'

type Variant = 'blur' | 'zoom' | 'gradient'

const VARIANT_CLASS: Record<Variant, string> = {
  blur: 'wellness-image-wrapper',
  zoom: 'image-zoom-card',
  gradient: 'botanical-gradient-card',
}

/**
 * Image with one of the WellNest botanical effects:
 * subtle hover blur, no-JS zoom, gradient overlay, optional scroll reveal.
 */
export const BotanicalImage = ({
  src,
  alt,
  variant,
  reveal = false,
  overlay,
  className = '',
  imgClassName = '',
  width,
  height,
  loading = 'lazy',
}: {
  src: string
  alt: string
  variant: Variant
  reveal?: boolean
  overlay?: ReactNode
  className?: string
  imgClassName?: string
  width?: number
  height?: number
  loading?: 'lazy' | 'eager'
}) => {
  const revealRef = useScrollReveal<HTMLDivElement>()

  return (
    <div
      ref={reveal ? revealRef : undefined}
      className={`${VARIANT_CLASS[variant]} ${reveal ? 'scroll-image-reveal' : ''} ${className}`}
    >
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        className={imgClassName}
      />
      {overlay && <div className="card-content">{overlay}</div>}
    </div>
  )
}
