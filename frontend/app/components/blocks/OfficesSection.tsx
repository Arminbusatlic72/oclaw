import {ArrowRight, MapPin, Phone} from 'lucide-react'
import Link from 'next/link'

import SanityImage from '@/app/components/SanityImage'
import {collectionPath} from '@/lib/collections'
import type {Locale} from '@/lib/i18n'
import type {ExtractPageBuilderType} from '@/sanity/lib/types'
import {sanityFetch} from '@/sanity/lib/live'
import {officeListQuery} from '@/sanity/lib/queries'

import styles from './OfficesSection.module.css'

type Block = ExtractPageBuilderType<'officesSection'>

export default async function OfficesSection({block, locale, isHomepage}: {block: Block; locale: Locale; isHomepage?: boolean}) {
  const {data: all} = await sanityFetch({query: officeListQuery, params: {language: locale}, perspective: 'published', stega: false})
  const maximum = Math.min(12, Math.max(1, block.maximumItems || 3))
  const selectedIds = (block.offices || []).map((reference) => reference._ref)
  const offices = (block.selectionMode === 'manual'
    ? selectedIds.map((id) => all.find((office) => office._id === id)).filter((office): office is NonNullable<typeof office> => Boolean(office))
    : all).slice(0, maximum)
  const illinoisOffice = isHomepage && offices.length === 3
    ? offices.find((office) => /^(il|illinois|ilinois)$/i.test(office.state?.trim() ?? ''))
    : undefined
  const orderedOffices = illinoisOffice
    ? [illinoisOffice, ...offices.filter((office) => office !== illinoisOffice)]
    : offices
  const imageSizes = illinoisOffice
    ? '(min-width: 768px) calc((min(92vw, 60rem) - clamp(1.25rem, 2vw, 1.75rem)) / 2), min(92vw, 30rem, 100vw - 40px)'
    : '(max-width: 714px) calc(100vw - max(40px, 8vw)), (max-width: 1098px) calc(45vw - 12px), min(29vw, 386px)'
  const dark = block.theme !== 'light'

  return <section id={block.anchor?.current || undefined} className={`home-offices-section ${dark ? 'home-offices-dark' : 'home-offices-light'}`}>
    <div className="container">
      <header className="home-offices-header">
        <div>{block.subtitle && <p className="site-eyebrow">{block.subtitle}</p>}<h2 className="site-block-heading">{block.heading}</h2></div>
        {block.description && <p className="site-block-subheading">{block.description}</p>}
      </header>
      {orderedOffices.length ? <div className={illinoisOffice ? `${styles.grid} ${styles.triangle}` : styles.grid}>
        {orderedOffices.map((office) => {
          const href = collectionPath('office', locale, office.slug)
          const locality = [office.city, office.state, office.postalCode].filter(Boolean).join(', ')
          const address = [office.streetAddress, office.addressLine2, locality].filter(Boolean)
          const mapAddress = [...address, office.country].filter(Boolean).join(', ')
          const mapSrc = office.streetAddress || office.city
            ? `https://www.google.com/maps/embed?${new URLSearchParams({hl: locale, origin: 'mfe', pb: `!1m3!2m1!1s${mapAddress}!6i14`}).toString()}`
            : null
          return <article className="home-office-card" key={office._id}>
            {mapSrc ? <div className="home-office-visual home-office-map">
              <iframe src={mapSrc} title={`${office.name} — ${mapAddress}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            </div> : <Link className="home-office-visual" href={href} aria-label={office.name || undefined}>
              {office.image?.asset?._ref ? <SanityImage id={office.image.asset._ref} alt={office.image.alt || office.name || ''} width={720} sizes={imageSizes} crop={office.image.crop} hotspot={office.image.hotspot} positionFromHotspot className="home-office-image" /> : <span className="home-office-image-fallback"><MapPin size={44} strokeWidth={1.3} /></span>}
            </Link>}
            <div className="home-office-content">
              <h3><Link href={href}>{office.name}</Link></h3>
              {address.length ? <address><MapPin size={18} aria-hidden="true" /><span>{address.map((line) => <span key={line}>{line}</span>)}</span></address> : null}
              {office.phone && <a className="home-office-phone" href={`tel:${office.phone.replace(/[^\d+]/g, '')}`}><Phone size={17} aria-hidden="true" />{office.phone}</a>}
              {block.showAttorneys !== false && office.attorneys?.length ? <div className="home-office-attorneys"><span>{locale === 'es' ? 'Abogados' : 'Attorneys'}</span>{office.attorneys.map((attorney) => attorney.slug ? <Link href={collectionPath('attorney', locale, attorney.slug)} key={attorney._id}>{attorney.fullName}</Link> : <span key={attorney._id}>{attorney.fullName}</span>)}</div> : null}
              <Link className="home-office-link" href={href}>{locale === 'es' ? 'Ver oficina' : 'View office'}<ArrowRight size={17} aria-hidden="true" /></Link>
            </div>
          </article>
        })}
      </div> : <p className="practice-empty">{locale === 'es' ? 'Próximamente publicaremos nuestras oficinas.' : 'Our offices will be published soon.'}</p>}
      {block.viewAllLabel && <div className="home-offices-view-all"><Link className="site-button-outline" href={collectionPath('office', locale)}>{block.viewAllLabel}</Link></div>}
    </div>
  </section>
}
