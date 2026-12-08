import {NextRequest, NextResponse} from 'next/server'
import {blogFilters, blogQueryParams} from '@/lib/blog-archive'
import {sanityFetch} from '@/sanity/lib/live'
import {blogPostsQuery} from '@/sanity/lib/queries'

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams
  const locale = query.get('language')
  const size = Number(query.get('size'))
  const cursorDate = query.get('date')
  const cursorId = query.get('id')
  if ((locale !== 'en' && locale !== 'es') || !Number.isInteger(size) || size < 1 || size > 50
    || !cursorId || !/^[a-zA-Z0-9_.-]{1,128}$/.test(cursorId)
    || !cursorDate || cursorDate.length > 40 || !Number.isFinite(Date.parse(cursorDate))) {
    return NextResponse.json({error: 'Invalid pagination parameters'}, {status: 400})
  }

  const filters = blogFilters({
    search: query.get('search') ?? undefined,
    category: query.get('category') ?? undefined,
    tag: query.get('tag') ?? undefined,
  })
  const {data: posts} = await sanityFetch({
    query: blogPostsQuery,
    params: {...blogQueryParams(locale, filters), cursorDate, cursorId, start: 0, end: size + 1},
    perspective: 'published',
    stega: false,
  })

  return NextResponse.json({posts: posts.slice(0, size), hasMore: posts.length > size})
}
