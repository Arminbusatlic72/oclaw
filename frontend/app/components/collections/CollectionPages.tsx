import Link from 'next/link'
import {notFound} from 'next/navigation'
import type {PortableTextBlock} from 'next-sanity'
import CustomPortableText from '@/app/components/PortableText'
import ResolvedLink from '@/app/components/ResolvedLink'
import ArchiveHero from '@/app/components/ArchiveHero'
import Image from '@/app/components/SanityImage'
import PracticeAreaCard from './PracticeAreaCard'
import AttorneyCard, {type AttorneyCardData} from './AttorneyCard'
import AttorneyProfile from './AttorneyProfile'
import {archiveId, breadcrumbs, collectionPath, type Collection} from '@/lib/collections'
import {absoluteUrl, navigationId, type Locale} from '@/lib/i18n'
import {sanityFetch} from '@/sanity/lib/live'
import {navigationQuery, attorneyListQuery, attorneyQuery, attorneysForOfficeQuery, attorneysForPracticeQuery, officeListQuery, officeQuery, practiceAreaArchiveQuery, practiceAreaQuery, practiceAreasQuery} from '@/sanity/lib/queries'

function JsonLd({value}: {value: object}) {return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(value).replace(/</g, '\\u003c')}} />}
function Breadcrumbs({items}: {items: Array<{name: string; path: string}>}) {return <><nav aria-label="Breadcrumb" className="collection-breadcrumbs">{items.map((item, i) => <span key={item.path}>{i > 0 && <span aria-hidden="true"> / </span>}<Link href={item.path}>{item.name}</Link></span>)}</nav><JsonLd value={breadcrumbs(items)} /></>}
function home(locale: Locale) {return {name: locale === 'es' ? 'Inicio' : 'Home', path: locale === 'es' ? '/es/' : '/'}}
function titleFor(type: Collection, locale: Locale) {return ({practiceArea: locale === 'es' ? 'Áreas de práctica' : 'Practice Areas', attorney: locale === 'es' ? 'Abogados' : 'Attorneys', office: locale === 'es' ? 'Oficinas' : 'Offices'})[type]}
type CollectionImage = {
  asset?: {_ref?: string} | null
  alt?: string | null
  crop?: import('@/sanity.types').SanityImageCrop | null
  hotspot?: import('@/sanity.types').SanityImageHotspot | null
}

function featureImage(image: CollectionImage | null | undefined, sizes: string) {
  if (!image?.asset?._ref) return null
  return (
    <Image
      id={image.asset._ref}
      alt={image.alt || ''}
      width={960}
      sizes={sizes}
      crop={image.crop}
      hotspot={image.hotspot}
      positionFromHotspot
      loading="eager"
      className="collection-feature-image"
    />
  )
}
function PersonCard({person, locale}: {person: AttorneyCardData; locale: Locale}) {return <AttorneyCard person={person} locale={locale} />}
type OfficeAttorney = {_id: string; fullName: string | null; slug?: string | null}
type OfficeSummary = {name: string | null; slug?: string | null; streetAddress?: string | null; addressLine2?: string | null; city?: string | null; state?: string | null; postalCode?: string | null; country?: string | null; phone?: string | null; email?: string | null; mapUrl?: string | null; openingHours?: Array<{_key: string; days?: string | null; hours?: string | null}> | null; attorneys?: OfficeAttorney[] | null}

function AssignedAttorneys({attorneys, locale}: {attorneys?: OfficeAttorney[] | null; locale: Locale}) {
  if (!attorneys?.length) return null
  return <div className="collection-office-attorneys"><h3>{locale === 'es' ? 'Abogados de esta oficina' : 'Attorneys at this office'}</h3><ul>{attorneys.map((attorney) => <li key={attorney._id}>{attorney.slug ? <Link href={collectionPath('attorney', locale, attorney.slug)}>{attorney.fullName}</Link> : attorney.fullName}</li>)}</ul></div>
}

function OfficeInfo({office, locale, link = false}: {office: OfficeSummary; locale: Locale; link?: boolean}) {
  const address = [office.streetAddress, office.addressLine2, [office.city, office.state, office.postalCode].filter(Boolean).join(', '), office.country].filter(Boolean)
  return <section className="collection-office-card"><h2>{link && office.slug ? <Link href={collectionPath('office', locale, office.slug)}>{office.name}</Link> : office.name}</h2>{address.length > 0 && <address>{address.map((line, i) => <span key={i}>{line}<br /></span>)}</address>}{office.phone && <p><a href={`tel:${office.phone.replace(/[^\d+]/g, '')}`}>{office.phone}</a></p>}{office.email && <p><a href={`mailto:${office.email}`}>{office.email}</a></p>}<AssignedAttorneys attorneys={office.attorneys} locale={locale} />{office.openingHours?.length ? <div className="collection-hours"><h3>{locale === 'es' ? 'Horario' : 'Hours'}</h3>{office.openingHours.map((row) => <p key={row._key}>{row.days}: {row.hours}</p>)}</div> : null}{office.mapUrl && <p><a href={office.mapUrl} target="_blank" rel="noopener noreferrer">{locale === 'es' ? 'Ver mapa' : 'View map'}</a></p>}</section>
}

export async function CollectionArchive({type, locale}: {type: Collection; locale: Locale}) {
  const label = titleFor(type, locale)
  const items = type === 'practiceArea' ? (await sanityFetch({query: practiceAreasQuery, params: {language: locale}, perspective: 'published', stega: false})).data : []
  const attorneys = type === 'attorney' ? (await sanityFetch({query: attorneyListQuery, params: {language: locale}, perspective: 'published', stega: false})).data : []
  const offices = type === 'office' ? (await sanityFetch({query: officeListQuery, params: {language: locale}, perspective: 'published', stega: false})).data : []
  const archive = type === 'practiceArea' ? (await sanityFetch({query: practiceAreaArchiveQuery, params: {id: archiveId(locale)}, perspective: 'published', stega: false})).data : null
  const crumbs = [home(locale), {name: label, path: collectionPath(type, locale)}]
  const title = archive?.heading || label
  const isPracticeArchive = type === 'practiceArea'
  const archiveTheme = archive?.theme === 'dark' ? 'dark' : 'light'
  const content = <>
    {isPracticeArchive && <ArchiveHero locale={locale} title={title} path={collectionPath(type, locale)} />}
    <main className="collection-page container">
      {!isPracticeArchive && <Breadcrumbs items={crumbs} />}
      {isPracticeArchive ? ((archive?.description || archive?.introduction) && <div className="archive-introduction">{archive?.description && <p>{archive.description}</p>}{archive?.introduction && <CustomPortableText value={archive.introduction as PortableTextBlock[]} />}</div>) : <header className="collection-heading"><p className="practice-eyebrow">OC Law Group</p><h1>{title}</h1>{archive?.description && <p>{archive.description}</p>}{archive?.introduction && <CustomPortableText value={archive.introduction as PortableTextBlock[]} />}</header>}
    {type === 'practiceArea' && archive?.cardsHeading && <header className="practice-section-header"><h2 className="site-block-heading">{archive.cardsHeading}</h2><span className="practice-divider" aria-hidden="true" /></header>}
    {type === 'practiceArea' && (items.length ? <div className="practice-card-grid practice-archive-grid">{items.map((area) => <PracticeAreaCard key={area._id} area={area} locale={locale} />)}</div> : <p role="status">{archive?.emptyMessage || (locale === 'es' ? 'Aún no hay áreas de práctica publicadas.' : 'No practice areas have been published yet.')}</p>)}
    {type === 'attorney' && (attorneys.length ? <div className="collection-people-grid">{attorneys.map((person) => <PersonCard key={person._id} person={person} locale={locale} />)}</div> : <p role="status">{locale === 'es' ? 'Aún no hay perfiles publicados.' : 'No attorney profiles have been published yet.'}</p>)}
    {type === 'office' && (offices.length ? <div className="collection-people-grid">{offices.map((office) => <OfficeInfo key={office._id} office={office} locale={locale} link />)}</div> : <p role="status">{locale === 'es' ? 'Aún no hay oficinas publicadas.' : 'No offices have been published yet.'}</p>)}
    </main>
  </>
  return isPracticeArchive ? <div className={`practice-archive-page practice-archive-${archiveTheme}`}>{content}</div> : content
}

export async function CollectionDetail({type, locale, slug}: {type: Collection; locale: Locale; slug: string}) {
  const label = titleFor(type, locale)
  const archive = collectionPath(type, locale)
  if (type === 'practiceArea') {
    const {data: area} = await sanityFetch({query: practiceAreaQuery, params: {language: locale, slug}, perspective: 'published', stega: false})
    if (!area) notFound()
    const [{data: all}, {data: attorneys}, {data: offices}] = await Promise.all([
      sanityFetch({query: practiceAreasQuery, params: {language: locale}, perspective: 'published', stega: false}),
      sanityFetch({query: attorneysForPracticeQuery, params: {language: locale, id: area._id}, perspective: 'published', stega: false}),
      sanityFetch({query: officeListQuery, params: {language: locale}, perspective: 'published', stega: false}),
    ])
    const associatedOfficeIds = new Set(attorneys.flatMap((person) => person.officeIds || []))
    const relatedOffices = offices.filter((office) => associatedOfficeIds.has(office._id))
    const crumbs = [home(locale), {name: label, path: archive}, {name: area.title || '', path: collectionPath(type, locale, slug)}]
    return <div className="collection-page container"><Breadcrumbs items={crumbs} /><div className="practice-detail"><main className="practice-article">{featureImage(area.mainImage, '(max-width: 650px) calc(100vw - max(40px, 8vw)), (max-width: 900px) calc(92vw - 272px), min(87vw - 320px, 816px)')}<h1>{area.title}</h1>{area.shortDescription && <p className="practice-lead">{area.shortDescription}</p>}{area.body && <CustomPortableText value={area.body as PortableTextBlock[]} />}{area.sections?.map((section) => <section key={section._key} className="practice-content-section">{section.heading && <h2>{section.heading}</h2>}{section.body && <CustomPortableText value={section.body as PortableTextBlock[]} />}</section>)}{attorneys.length > 0 && <section className="practice-related"><h2>{locale === 'es' ? 'Abogados relacionados' : 'Related attorneys'}</h2><div className="collection-people-grid">{attorneys.map((person) => <PersonCard key={person._id} person={person} locale={locale} />)}</div></section>}{relatedOffices.length > 0 && <section className="practice-related"><h2>{locale === 'es' ? 'Oficinas relacionadas' : 'Related offices'}</h2><div className="collection-people-grid">{relatedOffices.map((office) => <OfficeInfo key={office._id} office={office} locale={locale} link />)}</div></section>}{area.consultationLabel && (area.consultationLink ? <ResolvedLink className="practice-cta" link={area.consultationLink} locale={locale}>{area.consultationLabel}</ResolvedLink> : <Link className="practice-cta" href={locale === 'es' ? '/es/contacto/' : '/contact/'}>{area.consultationLabel}</Link>)}</main><aside className="practice-sidebar"><section className="practice-sidebar-panel"><h2>{label}</h2><nav aria-label={label}>{all.map((item) => item.slug && <Link key={item._id} href={collectionPath(type, locale, item.slug)} aria-current={item._id === area._id ? 'page' : undefined}>{item.title}</Link>)}</nav></section>{attorneys.length > 0 && <section className="practice-sidebar-panel"><h2>{locale === 'es' ? 'Nuestros abogados' : 'Our attorneys'}</h2><nav>{attorneys.map((person) => person.slug && <Link key={person._id} href={collectionPath('attorney', locale, person.slug)}>{person.fullName}</Link>)}</nav></section>}{relatedOffices.length > 0 && <div className="practice-sidebar-callout"><h2>{locale === 'es' ? 'Consulte con nosotros' : 'Get advice about your case'}</h2>{relatedOffices[0].phone && <a href={`tel:${relatedOffices[0].phone.replace(/[^\d+]/g, '')}`}>{relatedOffices[0].phone}</a>}<Link href={collectionPath('office', locale, relatedOffices[0].slug)}>{locale === 'es' ? 'Nuestras oficinas' : 'Our offices'}</Link></div>}</aside></div><JsonLd value={{'@context': 'https://schema.org', '@type': 'Service', name: area.title, description: area.shortDescription || undefined, url: absoluteUrl(collectionPath(type, locale, slug))}} /></div>
  }
  if (type === 'attorney') {
    const {data: person} = await sanityFetch({query: attorneyQuery, params: {language: locale, slug}, perspective: 'published', stega: false})
    if (!person) notFound()
    const {data: navigation} = await sanityFetch({query: navigationQuery, params: {id: navigationId(locale)}, perspective: 'published', stega: false})
    return <AttorneyProfile person={person} locale={locale} slug={slug} bookingAction={navigation?.ctaLink?.linkType === 'calendly' ? navigation.ctaLink : null} />
  }
  const {data: office} = await sanityFetch({query: officeQuery, params: {language: locale, slug}, perspective: 'published', stega: false})
  if (!office) notFound()
  const {data: attorneys} = await sanityFetch({query: attorneysForOfficeQuery, params: {language: locale, id: office._id}, perspective: 'published', stega: false})
  const crumbs = [home(locale), {name: label, path: archive}, {name: office.name || '', path: collectionPath(type, locale, slug)}]
  return <div className="collection-page container"><Breadcrumbs items={crumbs} /><div className="office-detail"><h1 className="collection-detail-title">{office.name}</h1>{featureImage(office.image, 'min(calc(100vw - max(40px, 8vw)), 1200px)')}<OfficeInfo office={office} locale={locale} />{attorneys.length > 0 && <section className="practice-related"><h2>{titleFor('attorney', locale)}</h2><div className="collection-people-grid">{attorneys.map((person) => <PersonCard key={person._id} person={person} locale={locale} />)}</div></section>}</div><JsonLd value={{'@context': 'https://schema.org', '@type': 'Place', name: office.name, address: {'@type': 'PostalAddress', streetAddress: [office.streetAddress, office.addressLine2].filter(Boolean).join(', '), addressLocality: office.city, addressRegion: office.state, postalCode: office.postalCode, addressCountry: office.country}, telephone: office.phone || undefined, url: absoluteUrl(collectionPath(type, locale, slug))}} /></div>
}
