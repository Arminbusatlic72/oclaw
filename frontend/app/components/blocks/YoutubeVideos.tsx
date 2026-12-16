import {Suspense} from 'react'
import {ArrowUpRight} from 'lucide-react'
import {stegaClean} from '@sanity/client/stega'

import YoutubeVideoPlayer from '@/app/components/blocks/YoutubeVideoPlayer'
import type {ExtractPageBuilderType} from '@/sanity/lib/types'

import {getYoutubeVideos} from '@/lib/youtube'
import type {Locale} from '@/lib/i18n'

type YoutubeVideosBlock = ExtractPageBuilderType<'youtubeVideos'>

function getYoutubeId(value?: string | null) {
  if (!value) return null

  try {
    const url = new URL(stegaClean(value))
    const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '')
    if (host !== 'youtube.com' && host !== 'youtu.be') return null
    const id =
      host === 'youtu.be'
        ? url.pathname.split('/')[1]
        : url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1]
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null
  } catch {
    return null
  }
}

type Card = {videoId: string; title: string; _key?: string}

export default function YoutubeVideos({
  block,
  locale = 'en',
}: {
  block: YoutubeVideosBlock
  locale?: Locale
}) {
  const limit = Number.isInteger(block.maxVideos) ? Math.min(12, Math.max(1, block.maxVideos!)) : 3
  const manual = (block.videos ?? [])
    .flatMap((video) => {
      const videoId = getYoutubeId(video.url)
      return video.title && videoId ? [{...video, title: video.title, videoId}] : []
    })
    .slice(0, limit)

  if (stegaClean(block.videoSource) === 'manual') {
    return <VideoSection block={block} locale={locale} videos={manual} />
  }

  return (
    <Suspense fallback={null}>
      <AutomaticVideos block={block} locale={locale} manual={manual} limit={limit} />
    </Suspense>
  )
}

async function AutomaticVideos({
  block,
  locale,
  manual,
  limit,
}: {
  block: YoutubeVideosBlock
  locale: Locale
  manual: Card[]
  limit: number
}) {
  const videos = await getYoutubeVideos(
    stegaClean(block.youtubeChannel),
    stegaClean(block.youtubePlaylistId)?.trim(),
  )
  return (
    <VideoSection
      block={block}
      locale={locale}
      videos={videos.length ? videos.slice(0, limit) : manual}
    />
  )
}

function VideoSection({
  block,
  locale,
  videos,
}: {
  block: YoutubeVideosBlock
  locale: Locale
  videos: Card[]
}) {
  if (!videos.length) return null

  const isDark = stegaClean(block.theme) === 'dark'

  return (
    <section
      id={block.anchor?.current || undefined}
      className={`youtube-videos-section ${isDark ? 'youtube-videos-dark' : 'youtube-videos-light'}`}
    >
      <div className="container">
        <header className="youtube-videos-header">
          <div>
            {block.eyebrow && <p className="site-eyebrow">{block.eyebrow}</p>}
            <h2 className="site-block-heading">{block.heading}</h2>
          </div>
          {block.description && <p>{block.description}</p>}
        </header>

        <div className="youtube-videos-grid">
          {videos.map((video, index) => (
            <article className="youtube-video-card" key={video._key || video.videoId}>
              <YoutubeVideoPlayer id={video.videoId} title={video.title} locale={locale} />
              <div className="youtube-video-title">
                <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <h3>{video.title}</h3>
              </div>
            </article>
          ))}
        </div>

        {block.channelUrl && block.buttonLabel && (
          <div className="youtube-videos-cta">
            <a
              className="site-button-outline"
              href={stegaClean(block.channelUrl)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {block.buttonLabel}
              <ArrowUpRight aria-hidden="true" size={18} />
            </a>
          </div>
        )}
      </div>
    </section>
  )
}
