'use client'

import {useEffect, useRef, useState} from 'react'
import {Play, X} from 'lucide-react'

import type {Locale} from '@/lib/i18n'

type YoutubeVideoPlayerProps = {
  id: string
  title: string
  locale: Locale
}

export default function YoutubeVideoPlayer({id, title, locale}: YoutubeVideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false)

  const posterRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  const spanish = locale === 'es'

  useEffect(() => {
    if (isPlaying) closeRef.current?.focus()
    else if (restoreFocus.current) posterRef.current?.focus()
  }, [isPlaying])

  if (isPlaying) {
    return (
      <div
        className="relative"
        onKeyDown={(event) => {
          if (event.key === 'Escape') setIsPlaying(false)
        }}
      >
        <button
          ref={closeRef}
          type="button"
          className="youtube-video-close"
          aria-label={spanish ? 'Cerrar video' : 'Close video'}
          onClick={() => setIsPlaying(false)}
        >
          <X size={20} aria-hidden="true" />
        </button>
        <iframe
          className="youtube-video-iframe"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&hl=${locale}`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    )
  }

  return (
    <button
      className="youtube-video-poster"
      type="button"
      ref={posterRef}
      onClick={() => {
        restoreFocus.current = true
        setIsPlaying(true)
      }}
      aria-label={spanish ? `Reproducir en YouTube: ${title}` : `Play on YouTube: ${title}`}
    >
      {/* YouTube's static image CDN is much lighter than loading an iframe per card. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
        alt=""
        width="480"
        height="360"
        loading="lazy"
        decoding="async"
      />
      <span className="youtube-video-shade" aria-hidden="true" />
      <span className="youtube-video-play" aria-hidden="true">
        <Play fill="currentColor" size={26} />
      </span>
    </button>
  )
}
