import Image from '@/app/components/SanityImage'
import Link from 'next/link'

import {localePath, type Locale} from '@/lib/i18n'
import type {FooterBrandBlock} from './types'

export default function FooterBrand({block, locale}: {block: FooterBrandBlock; locale: Locale}) {
  const imageId = block.logo?.asset?._ref
  if (!imageId && !block.supportingText) return null

  const image = imageId ? (
    <Image
      id={imageId}
      crop={block.logo?.crop}
      sizes="(max-width: 599px) min(calc(100vw - 40px), 380px), 380px"
      alt={block.logo?.alt || ''}
      width={380}
      htmlWidth={475}
      htmlHeight={158}
      className="h-auto max-h-[126.72px] w-auto max-w-full object-contain object-left"
    />
  ) : null

  return (
    <section>
      {image && block.linkToHomepage && block.logo?.alt ? (
        <Link href={localePath(locale)} className="inline-flex" aria-label={block.logo.alt}>
          {image}
        </Link>
      ) : (
        image
      )}
      {block.supportingText && (
        <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">
          {block.supportingText}
        </p>
      )}
    </section>
  )
}
