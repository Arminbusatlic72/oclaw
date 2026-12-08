import Link from 'next/link'
import {notFound} from 'next/navigation'
import {cache} from 'react'
import {ChevronLeft, ChevronRight, Search, Scale} from 'lucide-react'
import CustomPortableText from './PortableText'
import type {PortableTextBlock} from 'next-sanity'
import Image from './SanityImage'
import ArchiveHero from './ArchiveHero'
import BlogPostList from './BlogPostList'
import {blogArchiveHref, blogFilters, blogQueryParams, type BlogListPost} from '@/lib/blog-archive'
import {archiveId, archivePath, postPath} from '@/lib/blog'
import {archiveMetadata} from '@/lib/blog-metadata'
import type {Locale} from '@/lib/i18n'
import {sanityFetch} from '@/sanity/lib/live'
import {blogArchiveFacetsQuery, blogArchiveQuery, blogCountQuery, blogPostsQuery} from '@/sanity/lib/queries'

export function archivePageNumber(value?: string) {
  if (value === undefined) return 1
  if (!/^[1-9]\d*$/.test(value)) return null
  const number = Number(value)
  return Number.isSafeInteger(number) ? number : null
}

const getArchive = cache(async (locale: Locale) => {
  const {data} = await sanityFetch({query: blogArchiveQuery, params: {id: archiveId(locale)}, perspective: 'published', stega: false})
  return data
})

export async function getArchiveMetadata(locale: Locale, rawPage?: string) {
  const page = archivePageNumber(rawPage)
  if (!page) return {}
  return archiveMetadata(await getArchive(locale), locale, page)
}

type BlogArchiveProps = {locale: Locale; rawPage?: string; search?: string; category?: string; tag?: string}
type BlogFacets = {categories: string[] | null; tags: string[] | null; recent: BlogListPost[] | null}

export default async function BlogArchive({locale, rawPage, search: rawSearch, category: rawCategory, tag: rawTag}: BlogArchiveProps) {
  const page = archivePageNumber(rawPage)
  if (!page) notFound()
  const isSpanish = locale === 'es'
  const filters = blogFilters({search: rawSearch, category: rawCategory, tag: rawTag})
  const {search, category, tag} = filters
  const archive = await getArchive(locale)
  const pageSize = archive?.postsPerPage && Number.isInteger(archive.postsPerPage) && archive.postsPerPage >= 1 && archive.postsPerPage <= 50 ? archive.postsPerPage : 3
  if (!Number.isSafeInteger(page * pageSize)) notFound()
  const params = blogQueryParams(locale, filters)
  const [countResult, postsResult, facetsResult] = await Promise.all([
    sanityFetch({query: blogCountQuery, params, perspective: 'published', stega: false}),
    sanityFetch({query: blogPostsQuery, params: {...params, cursorDate: '', cursorId: '', start: (page - 1) * pageSize, end: page * pageSize}, perspective: 'published', stega: false}),
    sanityFetch({query: blogArchiveFacetsQuery, params: {language: locale}, perspective: 'published', stega: false}),
  ])
  const count = countResult.data as number
  const posts = postsResult.data
  const facets = facetsResult.data as BlogFacets
  const pages = Math.max(1, Math.ceil(count / pageSize))
  if (page > pages) notFound()
  const pageNumbers = [...new Set([1, pages, page - 1, page, page + 1].filter((number) => number >= 1 && number <= pages))].sort((a, b) => a - b)

  const title = archive?.heading || (isSpanish ? 'Blog en Español' : 'Blog')
  const basePath = archivePath(locale)
  const hrefFor = ({page: destination, ...nextFilters}: {page?: number; search?: string; category?: string; tag?: string} = {}) =>
    blogArchiveHref(locale, {...filters, ...nextFilters}, destination)
  const listKey = [hrefFor({page}), pageSize, count, ...posts.map((post) => post._rev)].join(':')
  const dateFormatter = new Intl.DateTimeFormat(isSpanish ? 'es' : 'en', {day: '2-digit', month: 'short', year: '2-digit', timeZone: 'UTC'})
  const activeFilter = search || category || tag
  const categories = (facets?.categories || []).filter(Boolean).sort((a, b) => a.localeCompare(b))
  const tags = (facets?.tags || []).filter(Boolean).sort((a, b) => a.localeCompare(b))

  return <>
    <ArchiveHero locale={locale} title={title} path={basePath} />
    <main className="blog-archive">
      <div className="container blog-archive-layout">
        <section className="blog-post-list" aria-label={isSpanish ? 'Artículos' : 'Articles'}>
          {(archive?.description || archive?.introduction || (archive?.ctaLabel && archive.ctaHref)) && <header className="blog-archive-intro">
            {archive?.description && <p>{archive.description}</p>}
            {archive?.introduction && <CustomPortableText value={archive.introduction as PortableTextBlock[]} />}
            {archive?.ctaLabel && archive.ctaHref && <Link href={archive.ctaHref}>{archive.ctaLabel}</Link>}
          </header>}

          {activeFilter && <div className="blog-filter-summary" role="status"><span>{count} {count === 1 ? (isSpanish ? 'resultado' : 'result') : (isSpanish ? 'resultados' : 'results')}</span><Link href={basePath}>{isSpanish ? 'Borrar filtros' : 'Clear filters'}</Link></div>}

          {posts.length ? <BlogPostList key={listKey} initialPosts={posts} initialHasMore={page < pages} locale={locale} filters={filters} page={page} pageSize={pageSize} /> : <div className="blog-empty" role="status"><h2>{isSpanish ? 'No encontramos artículos' : 'No articles found'}</h2><p>{archive?.emptyMessage || (isSpanish ? 'Prueba con otra búsqueda o elimina los filtros.' : 'Try a different search or clear the active filters.')}</p><Link href={basePath}>{isSpanish ? 'Ver todos los artículos' : 'View all articles'}</Link></div>}

          {pages > 1 && <nav aria-label={isSpanish ? 'Páginas del blog' : 'Blog pages'} className="blog-pagination">
            <Link prefetch={false} href={page > 1 ? hrefFor({page: page - 1}) : hrefFor({page: 1})} aria-disabled={page === 1} tabIndex={page === 1 ? -1 : undefined} rel={page > 1 ? 'prev' : undefined} aria-label={isSpanish ? 'Página anterior' : 'Previous page'}><ChevronLeft aria-hidden="true" /></Link>
            {pageNumbers.map((number, index) => <span key={number} className="blog-pagination-item">{index > 0 && number > pageNumbers[index - 1] + 1 && <span aria-hidden="true">…</span>}<Link prefetch={false} href={hrefFor({page: number})} aria-current={number === page ? 'page' : undefined}>{number}</Link></span>)}
            <Link prefetch={false} href={page < pages ? hrefFor({page: page + 1}) : hrefFor({page})} aria-disabled={page === pages} tabIndex={page === pages ? -1 : undefined} rel={page < pages ? 'next' : undefined} aria-label={isSpanish ? 'Página siguiente' : 'Next page'}><ChevronRight aria-hidden="true" /></Link>
          </nav>}
        </section>

        <aside className="blog-sidebar" aria-label={isSpanish ? 'Herramientas del blog' : 'Blog tools'}>
          <section className="blog-sidebar-card blog-search-card"><form action={basePath} role="search"><label className="sr-only" htmlFor="blog-search">{isSpanish ? 'Buscar artículos' : 'Search articles'}</label><input id="blog-search" type="search" name="search" defaultValue={search} placeholder={isSpanish ? 'Buscar artículo…' : 'Search post…'} /><button type="submit" aria-label={isSpanish ? 'Buscar' : 'Search'}><Search aria-hidden="true" /></button></form></section>

          {categories.length > 0 && <section className="blog-sidebar-card"><h2>{isSpanish ? 'Categorías' : 'Categories'}</h2><nav className="blog-category-list" aria-label={isSpanish ? 'Categorías' : 'Categories'}>{categories.map((item) => <Link key={item} prefetch={false} href={hrefFor({category: item, tag: '', page: 1})} aria-current={category === item ? 'true' : undefined}><ChevronRight aria-hidden="true" />{item}</Link>)}</nav></section>}

          {facets?.recent?.length ? <section className="blog-sidebar-card"><h2>{isSpanish ? 'Artículos recientes' : 'Recent Posts'}</h2><div className="blog-recent-list">{facets.recent.map((post) => <article key={post._id}>{post.featuredImage?.asset?._ref && <Image id={post.featuredImage.asset._ref} alt={post.featuredImage.alt || ''} width={96} sizes="(min-width: 701px) and (max-width: 900px) 72px, 93px" crop={post.featuredImage.crop} hotspot={post.featuredImage.hotspot} positionFromHotspot className="blog-recent-image" />}<div><h3><Link prefetch={false} href={postPath(locale, post.slug!)}>{post.title}</Link></h3><time dateTime={post.publishedAt!}>{dateFormatter.format(new Date(post.publishedAt!)).toUpperCase()}</time></div></article>)}</div></section> : null}

          {tags.length > 0 && <section className="blog-sidebar-card"><h2>{isSpanish ? 'Etiquetas' : 'Tags'}</h2><div className="blog-tag-list">{tags.map((item) => <Link key={item} prefetch={false} href={hrefFor({tag: item, category: '', page: 1})} aria-current={tag === item ? 'true' : undefined}>{item}</Link>)}</div></section>}

          <section className="blog-consultation-card"><Scale aria-hidden="true" /><h2>{isSpanish ? 'Obtén asesoría sobre tu caso' : 'Get Advice About Your Case'}</h2><p>{isSpanish ? 'Nuestro equipo está listo para escuchar.' : 'Our legal team is ready to listen.'}</p><Link href={isSpanish ? '/es/contacto' : '/contact'}>{isSpanish ? 'Contáctanos' : 'Contact Us'}</Link></section>
        </aside>
      </div>
    </main>
  </>
}
