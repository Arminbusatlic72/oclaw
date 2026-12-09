/**
 * This component uses Portable Text to render rich content blocks.
 *
 * You can learn more about Portable Text on:
 * https://www.sanity.io/docs/block-content
 * https://github.com/portabletext/react-portabletext
 * https://portabletext.org/
 *
 */

import {PortableText, type PortableTextComponents, type PortableTextBlock} from 'next-sanity'
import ResolvedLink from '@/app/components/ResolvedLink'
import Image from '@/app/components/SanityImage'

export default function CustomPortableText({
  className,
  plainCode = false,
  value,
}: {
  className?: string
  plainCode?: boolean
  value: PortableTextBlock[]
}) {
  const components: PortableTextComponents = {
    types: {
      image: ({value}) => {
        if (!value?.asset?._ref) {
          return null
        }

        return (
          <figure className="my-8">
            <Image
              id={value.asset._ref}
              alt={value.alt || ''}
              width={672}
              sizes="min(calc(100vw - 40px), 672px)"
              crop={value.crop}
              hotspot={value.hotspot}
              mode="cover"
              className="rounded-sm"
            />
            {value.caption && <figcaption>{value.caption}</figcaption>}
          </figure>
        )
      },
    },
    marks: {
      link: ({children, value: link}) => {
        return <ResolvedLink link={link}>{children}</ResolvedLink>
      },
      ...(plainCode
        ? {code: ({children}: {children: React.ReactNode}) => <span>{children}</span>}
        : {}),
    },
  }

  return (
    <div
      className={`prose prose-slate max-w-none prose-a:text-brand prose-a:no-underline hover:prose-a:underline dark:prose-invert ${className}`}
    >
      <PortableText components={components} value={value} />
    </div>
  )
}
