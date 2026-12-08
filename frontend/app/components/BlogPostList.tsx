'use client'

import {useRef, useState, type MouseEvent} from 'react'
import Link from 'next/link'
import Image from './SanityImage'
import {blogArchiveHref, blogSearchParams, type BlogListPost} from '@/lib/blog-archive'
import {postPath} from '@/lib/blog-routing'
import type {Locale} from '@/lib/i18n'

type Props = {
  initialPosts: BlogListPost[]
  initialHasMore: boolean
  locale: Locale
  filters: {search: string; category: string; tag: string}
  page: number
  pageSize: number
}

export default function BlogPostList({initialPosts, initialHasMore, locale, filters, page, pageSize}: Props) {
  const [loaded, setLoaded] = useState({posts: initialPosts, hasMore: initialHasMore, nextPage: page + 1})
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState('')
  const [failed, setFailed] = useState(false)
  const inFlight = useRef(false)
  const isSpanish = locale === 'es'
  const dateFormatter = new Intl.DateTimeFormat(locale, {day: '2-digit', month: 'short', year: '2-digit', timeZone: 'UTC'})

  async function loadMore(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (failed) return
    event.preventDefault()
    const cursor = loaded.posts.at(-1)
    if (inFlight.current || !cursor?.publishedAt) return

    inFlight.current = true
    setPending(true)
    setStatus('')
    const query = blogSearchParams(filters)
    query.set('language', locale)
    query.set('size', String(pageSize))
    query.set('date', cursor.publishedAt)
    query.set('id', cursor._id)

    try {
      const response = await fetch(`/api/blog/posts/?${query}`)
      if (!response.ok) throw new Error('Blog pagination failed')
      const result: {posts: BlogListPost[]; hasMore: boolean} = await response.json()
      const existing = new Set(loaded.posts.map((post) => post._id))
      const newPosts = result.posts.filter((post) => !existing.has(post._id))
      setLoaded({posts: [...loaded.posts, ...newPosts], hasMore: result.hasMore && newPosts.length > 0, nextPage: loaded.nextPage + 1})
      setStatus(newPosts.length
        ? (isSpanish ? `Artículos añadidos: ${newPosts.length}.` : `Posts added: ${newPosts.length}.`)
        : (isSpanish ? 'No hay más artículos.' : 'No more posts.'))
    } catch {
      setFailed(true)
      setStatus(isSpanish ? 'No se pudieron cargar más artículos.' : 'Could not load more posts.')
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  return <>
    {loaded.posts.map((post) => {
      const href = postPath(locale, post.slug)
      const category = post.categories?.[0]
      return <article key={post._id} className="blog-archive-post">
        {post.featuredImage?.asset?._ref && <Link prefetch={false} href={href} className="blog-post-image-link" tabIndex={-1} aria-hidden="true">
          <Image id={post.featuredImage.asset._ref} alt={post.featuredImage.alt || ''} width={840} sizes="(max-width: 700px) calc(100vw - max(40px, 8vw)), (max-width: 900px) 56vw, min(62vw, 820px)" crop={post.featuredImage.crop} hotspot={post.featuredImage.hotspot} positionFromHotspot loading="lazy" className="blog-post-image" />
        </Link>}
        <div className="blog-post-meta">
          <span>{isSpanish ? 'POR' : 'BY'} <strong>{post.author || category || (isSpanish ? 'EQUIPO LEGAL' : 'LEGAL TEAM')}</strong></span>
          {category && post.author && <><i aria-hidden="true" /><Link prefetch={false} href={blogArchiveHref(locale, {...filters, category, tag: ''})}>{category}</Link></>}
          {post.publishedAt && <><i aria-hidden="true" /><time dateTime={post.publishedAt}>{dateFormatter.format(new Date(post.publishedAt)).toUpperCase()}</time></>}
        </div>
        <h2><Link prefetch={false} href={href}>{post.title}</Link></h2>
        {post.excerpt && <p>{post.excerpt}</p>}
        <Link prefetch={false} href={href} className="blog-read-more">{isSpanish ? 'LEER MÁS…' : 'READ MORE…'}</Link>
      </article>
    })}
    <div className="blog-load-more">
      {loaded.hasMore && <Link prefetch={false} href={blogArchiveHref(locale, filters, loaded.nextPage)} onClick={loadMore} aria-disabled={pending} rel="next">
        {pending ? (isSpanish ? 'Cargando…' : 'Loading…') : failed ? (isSpanish ? 'Página siguiente' : 'Next page') : (isSpanish ? 'Cargar más' : 'Load more')}
      </Link>}
      <p role="status" className={failed ? undefined : 'sr-only'}>{status}</p>
    </div>
  </>
}
