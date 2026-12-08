import type {Metadata} from 'next'

import DynamicPage from '@/app/components/DynamicPage'
import HomepageSetupRequired from '@/app/components/HomepageSetupRequired'
import {getHomepage} from '@/lib/homepage'
import {localizeContent} from '@/lib/localized-content'
import {pageMetadata} from '@/lib/page-metadata'
import {settingsQuery} from '@/sanity/lib/queries'
import {sanityFetch} from '@/sanity/lib/live'

export async function generateMetadata(): Promise<Metadata> {
  const {data: page} = await getHomepage('en')
  if (!page || (page.language && page.language !== 'en')) {
    return {
      title: 'Homepage setup required',
      alternates: {canonical: 'https://www.oclaw.us/'},
      robots: {index: false, follow: false},
    }
  }
  return pageMetadata(page, 'en', null, true)
}

export default async function Page() {
  const {data: homePage} = await getHomepage('en', true)
  if (homePage && (!homePage.language || homePage.language === 'en')) {
    return <DynamicPage page={await localizeContent(homePage, 'en')} isHomepage />
  }

  const {data: settings} = await sanityFetch({query: settingsQuery, params: {id: 'siteSettings'}})
  return (
    <HomepageSetupRequired
      locale="en"
      hasSettings={Boolean(settings)}
      hasHomepageReference={Boolean(settings?.homePage?._ref)}
    />
  )
}
