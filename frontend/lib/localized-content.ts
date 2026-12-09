import {cache} from 'react'

import {sanityFetch} from '@/sanity/lib/live'
import {homePageIdsQuery, translationQuery} from '@/sanity/lib/queries'
import {
  archivePath,
  linkedTranslationPaths,
  localePath,
  mapContentLinks,
  type Locale,
  type PageTarget,
} from '@/lib/i18n'

const getHomeIds = cache(async () => {
  const {data} = await sanityFetch({query: homePageIdsQuery, stega: false})
  return Object.fromEntries(
    data.map((home) => [home._id === 'siteSettings-es' ? 'es' : 'en', home.pageId]),
  )
})

const getTranslations = cache((id: string) =>
  sanityFetch({query: translationQuery, params: {id}, stega: false}),
)

export async function translationPaths(
  id: string,
  currentLocale: Locale,
  currentSlug?: string | null,
  isHome = false,
) {
  const sourceId = id.replace(/^drafts\./, '')
  const [{data}, homeIds] = await Promise.all([getTranslations(sourceId), getHomeIds()])
  return linkedTranslationPaths(currentLocale, currentSlug, data?.translations, homeIds, isHome)
}

async function resolvePageTarget(target: PageTarget, locale: Locale) {
  if (target.language !== locale && !(locale === 'en' && !target.language)) return null

  const resolvedArchivePath = archivePath(target, locale)
  if (resolvedArchivePath) return resolvedArchivePath

  const homeIds = await getHomeIds()
  if (homeIds[locale] === target._id.replace(/^drafts\./, '')) return localePath(locale)
  return target.slug ? localePath(locale, target.slug) : null
}

/**
 * Resolve page references before sending page-builder data to client components.
 * A missing target is deliberately removed instead of falling back across languages.
 */
export async function localizeContent<T>(input: T, locale: Locale): Promise<T> {
  return mapContentLinks(input, locale, resolvePageTarget)
}
