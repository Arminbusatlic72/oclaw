import {draftMode} from 'next/headers'
import {cache} from 'react'

import {settingsId, type Locale} from '@/lib/i18n'
import {sanityFetch} from '@/sanity/lib/live'
import {homePageQuery} from '@/sanity/lib/queries'

const fetchHomepage = cache((locale: Locale, stega: boolean) =>
  sanityFetch({query: homePageQuery, params: {id: settingsId(locale)}, stega}),
)

/** Published renders share the same query result with metadata and navigation. */
export async function getHomepage(locale: Locale, visualEditing = false) {
  const stega = visualEditing && (await draftMode()).isEnabled
  return fetchHomepage(locale, stega)
}
