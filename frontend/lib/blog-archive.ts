import {archivePath} from './blog-routing'
import type {Locale} from './i18n'
import type {SanityImageCrop, SanityImageHotspot} from '@/sanity.types'

export type BlogListPost = {
  _id: string
  title: string | null
  slug: string
  excerpt: string | null
  author: string | null
  publishedAt: string | null
  categories: string[] | null
  featuredImage: {
    alt?: string | null
    asset?: {_ref?: string} | null
    crop?: SanityImageCrop | null
    hotspot?: SanityImageHotspot | null
  } | null
}

type BlogFilters = {search?: string; category?: string; tag?: string}

export function blogFilters(values: BlogFilters) {
  const clean = (value?: string) => typeof value === 'string' ? value.trim().slice(0, 100) : ''
  return {search: clean(values.search), category: clean(values.category), tag: clean(values.tag)}
}

export function blogSearchParams(filters: BlogFilters) {
  const query = new URLSearchParams()
  for (const key of ['search', 'category', 'tag'] as const) {
    if (filters[key]) query.set(key, filters[key])
  }
  return query
}

export function blogArchiveHref(locale: Locale, filters: BlogFilters, page = 1) {
  const query = blogSearchParams(filters)
  if (page > 1) query.set('page', String(page))
  const path = archivePath(locale)
  return query.size ? `${path}?${query}` : path
}

export function blogQueryParams(locale: Locale, filters: ReturnType<typeof blogFilters>) {
  const search = filters.search.replaceAll('*', '')
  return {language: locale, search: filters.search, category: filters.category, filterTag: filters.tag, searchPattern: search ? `*${search}*` : ''}
}
