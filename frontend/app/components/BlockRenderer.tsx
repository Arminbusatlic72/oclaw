import React from 'react'

import HeroSlider from '@/app/components/blocks/HeroSlider'
import CardGrid from '@/app/components/blocks/CardGrid'
import ProcessSteps from '@/app/components/blocks/ProcessSteps'
import ParallaxFeatures from '@/app/components/blocks/ParallaxFeatures'
import Cta from '@/app/components/Cta'
import Info from '@/app/components/InfoSection'
import WhyChooseUs from '@/app/components/blocks/WhyChooseUs'
import PracticeAreasSection from '@/app/components/blocks/PracticeAreasSection'
import AttorneysSection from '@/app/components/blocks/AttorneysSection'
import PageHero from '@/app/components/blocks/PageHero'
import EditorialSection from '@/app/components/blocks/EditorialSection'
import CtaBanner from '@/app/components/blocks/CtaBanner'
import ContactInfoCards from '@/app/components/blocks/ContactInfoCards'
import ContactDetailsCards from '@/app/components/blocks/ContactDetailsCards'
import ContactForm from '@/app/components/blocks/ContactForm'
import LocationMap from '@/app/components/blocks/LocationMap'
import OfficesSection from '@/app/components/blocks/OfficesSection'
import StatisticsSection from '@/app/components/blocks/StatisticsSection'
import YoutubeVideos from '@/app/components/blocks/YoutubeVideos'
import TestimonialsSection from '@/app/components/blocks/TestimonialsSection'
import CalendlyBooking from '@/app/components/blocks/CalendlyBooking'
import type {Locale} from '@/lib/i18n'
import {dataAttr} from '@/sanity/lib/utils'
import {PageBuilderSection} from '@/sanity/lib/types'

type BlockProps = {
  index: number
  block: PageBuilderSection
  pageId: string
  pageType: string
  locale?: Locale
  isHomepage?: boolean
}

type BlocksType = {
  [key: string]: React.FC<BlockProps>
}

const Blocks = {
  heroSlider: HeroSlider,
  cardGrid: CardGrid,
  processSteps: ProcessSteps,
  parallaxFeatures: ParallaxFeatures,
  callToAction: Cta,
  infoSection: Info,
  whyChooseUs: WhyChooseUs,
  pageHero: PageHero,
  editorialSection: EditorialSection,
  ctaBanner: CtaBanner,
  contactInfoCards: ContactInfoCards,
  contactDetailsCards: ContactDetailsCards,
  locationMap: LocationMap,
  statisticsSection: StatisticsSection,
  youtubeVideos: YoutubeVideos,
  testimonialsSection: TestimonialsSection,
  calendlyBooking: CalendlyBooking,
} as BlocksType

/**
 * Used by the <PageBuilder>, this component renders a the component that matches the block type.
 */
export default function BlockRenderer({block, index, pageId, pageType, locale = 'en', isHomepage}: BlockProps) {
  if (block._type === 'practiceAreasSection') return <div data-sanity={dataAttr({id: pageId, type: pageType, path: `pageBuilder[_key=="${block._key}"]`}).toString()}><PracticeAreasSection block={block} locale={locale} /></div>
  if (block._type === 'attorneysSection') return <div data-sanity={dataAttr({id: pageId, type: pageType, path: `pageBuilder[_key=="${block._key}"]`}).toString()}><AttorneysSection block={block} locale={locale} /></div>
  if (block._type === 'contactForm') return <div data-sanity={dataAttr({id: pageId, type: pageType, path: `pageBuilder[_key=="${block._key}"]`}).toString()}><ContactForm block={block} locale={locale} /></div>
  if (block._type === 'officesSection') return <div data-sanity={dataAttr({id: pageId, type: pageType, path: `pageBuilder[_key=="${block._key}"]`}).toString()}><OfficesSection block={block} locale={locale} isHomepage={isHomepage} /></div>
  // Block does exist
  if (typeof Blocks[block._type] !== 'undefined') {
    return (
      <div
        key={block._key}
        data-sanity={dataAttr({
          id: pageId,
          type: pageType,
          path: `pageBuilder[_key=="${block._key}"]`,
        }).toString()}
      >
        {React.createElement(Blocks[block._type], {
          key: block._key,
          block: block,
          index: index,
          pageId: pageId,
          pageType: pageType,
          locale: locale,
        })}
      </div>
    )
  }
  // Block doesn't exist yet
  return React.createElement(
    () => (
      <div className="w-full bg-gray-100 text-center text-gray-500 p-20 rounded">
        A &ldquo;{block._type}&rdquo; block hasn&apos;t been created
      </div>
    ),
    {key: block._key},
  )
}
