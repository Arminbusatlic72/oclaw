import type {Metadata} from 'next'

import DynamicPage from '@/app/components/DynamicPage'
import HomepageSetupRequired from '@/app/components/HomepageSetupRequired'
import {getHomepage} from '@/lib/homepage'
import {localizeContent} from '@/lib/localized-content'
import {pageMetadata} from '@/lib/page-metadata'
import {sanityFetch} from '@/sanity/lib/live'
import {settingsQuery} from '@/sanity/lib/queries'

export async function generateMetadata(): Promise<Metadata> {
  const {data: page} = await getHomepage('es')
  if (!page || page.language !== 'es') {
    return {
      title: 'Se requiere configurar la página de inicio',
      alternates: {canonical: 'https://www.oclaw.us/es/'},
      robots: {index: false, follow: false},
    }
  }
  return pageMetadata(page, 'es', null, true)
}

export default async function Page() {
  const {data: page} = await getHomepage('es', true)
  if (page?.language === 'es') {
    return <DynamicPage page={await localizeContent(page, 'es')} isHomepage />
  }

  const {data: settings} = await sanityFetch({
    query: settingsQuery,
    params: {id: 'siteSettings-es'},
  })
  return (
    <HomepageSetupRequired
      locale="es"
      hasSettings={Boolean(settings)}
      hasHomepageReference={Boolean(settings?.homePage?._ref)}
    />
  )
}
