import {SanityImage, type WrapperProps} from 'sanity-image'

import {dataset, projectId} from '@/sanity/lib/api'

type Props = Omit<WrapperProps<'img'>, 'as' | 'preview'> & {
  fill?: boolean
  quality?: 75 | 85
  lqip?: string | null
  positionFromHotspot?: boolean
}

export default function Image({
  fill,
  quality = 75,
  lqip,
  positionFromHotspot,
  loading = 'lazy',
  sizes,
  className,
  style,
  ...props
}: Props) {
  const {crop, hotspot} = props
  const position = positionFromHotspot && hotspot
    ? {
        objectPosition: `${cropRelativePercent(hotspot.x, crop?.left, crop?.right)}% ${cropRelativePercent(hotspot.y, crop?.top, crop?.bottom)}%`,
      }
    : undefined
  return (
    <SanityImage
      {...props}
      baseUrl={`https://cdn.sanity.io/images/${projectId}/${dataset}/`}
      queryParams={{...props.queryParams, q: quality}}
      loading={loading}
      sizes={loading === 'lazy' ? `auto, ${sizes ?? '100vw'}` : sizes}
      className={fill ? `absolute inset-0 h-full w-full ${className ?? ''}` : className}
      style={{
        ...position,
        ...(lqip?.startsWith('data:image/jpeg;base64,') && {
          backgroundImage: `url("${lqip}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'inherit',
        }),
        ...style,
      }}
    />
  )
}

function cropRelativePercent(value: number, start = 0, end = 0) {
  const remaining = 1 - start - end
  return remaining > 0 ? Math.min(100, Math.max(0, 100 * (value - start) / remaining)) : 50
}
