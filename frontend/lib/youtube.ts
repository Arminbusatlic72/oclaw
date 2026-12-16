import 'server-only'

import {unstable_cache} from 'next/cache'
import {cache} from 'react'

const revalidate = 3600
const maxDataAge = 28 * 24 * 60 * 60 * 1000
const videoIdPattern = /^[A-Za-z0-9_-]{11}$/

type ListResponse<T> = {items?: T[]; nextPageToken?: string}
type Channel = {contentDetails?: {relatedPlaylists?: {uploads?: string}}}
type PlaylistItem = {contentDetails?: {videoId?: string}}
type Video = {
  id: string
  status?: {privacyStatus?: string; embeddable?: boolean}
  snippet?: {title?: string; liveBroadcastContent?: string}
}

class YoutubeError extends Error {}

async function list<T>(resource: string, params: Record<string, string>, signal: AbortSignal) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`)
  url.search = new URLSearchParams(params).toString()

  try {
    const response = await fetch(url, {
      headers: {'x-goog-api-key': process.env.YOUTUBE_API_KEY!.trim()},
      cache: 'no-store',
      signal,
    })
    if (!response.ok) throw new YoutubeError(`${resource} HTTP ${response.status}`)
    return (await response.json()) as ListResponse<T>
  } catch (error) {
    if (error instanceof YoutubeError) throw error
    throw new YoutubeError(signal.aborted ? 'request timed out' : 'request failed')
  }
}

async function loadUploadsPlaylist(handle: string) {
  const {items} = await list<Channel>(
    'channels',
    {
      part: 'contentDetails',
      forHandle: handle,
      fields: 'items(contentDetails/relatedPlaylists/uploads)',
    },
    AbortSignal.timeout(3000),
  )
  const id = items?.[0]?.contentDetails?.relatedPlaylists?.uploads
  if (!id) throw new YoutubeError('uploads playlist unavailable')
  return {id, fetchedAt: Date.now()}
}

const cachedUploadsPlaylist = unstable_cache(loadUploadsPlaylist, ['youtube-uploads-v1'], {
  revalidate,
})

async function loadPlaylistVideos(playlistId: string) {
  const videos = []
  const seen = new Set<string>()
  const signal = AbortSignal.timeout(3500)
  let pageToken: string | undefined

  // Bound the cold-load time and quota even for playlists with many unavailable items.
  for (let page = 0; page < 3; page++) {
    const result = await list<PlaylistItem>(
      'playlistItems',
      {
        part: 'contentDetails',
        playlistId,
        maxResults: '50',
        fields: 'nextPageToken,items(contentDetails/videoId)',
        ...(pageToken ? {pageToken} : {}),
      },
      signal,
    )
    const ids = new Set(
      (result.items ?? [])
        .map((item) => item.contentDetails?.videoId)
        .filter((id): id is string => Boolean(id && videoIdPattern.test(id) && !seen.has(id))),
    )
    if (ids.size) {
      const {items} = await list<Video>(
        'videos',
        {
          part: 'snippet,status',
          id: [...ids].join(','),
          fields: 'items(id,snippet(title,liveBroadcastContent),status(privacyStatus,embeddable))',
        },
        signal,
      )
      const byId = new Map(items?.map((item) => [item.id, item]))
      for (const videoId of ids) {
        seen.add(videoId)
        const video = byId.get(videoId)
        const title = video?.snippet?.title?.trim()
        if (
          title &&
          video?.status?.privacyStatus === 'public' &&
          video.status.embeddable &&
          video.snippet?.liveBroadcastContent !== 'upcoming'
        ) {
          videos.push({videoId, title, url: `https://www.youtube.com/watch?v=${videoId}`})
        }
      }
    }
    pageToken = result.nextPageToken
    if (videos.length >= 12 || !pageToken) break
  }
  if (!videos.length) throw new YoutubeError('no usable videos')
  return {videos: videos.slice(0, 12), fetchedAt: Date.now()}
}

const cachedPlaylistVideos = cache(
  unstable_cache(loadPlaylistVideos, ['youtube-videos-v1'], {revalidate}),
)

export const getYoutubeVideos = cache(async (channel?: string, playlistId?: string) => {
  if (!process.env.YOUTUBE_API_KEY?.trim()) return []
  try {
    const handle = (channel?.trim() || '@OCLawGroupLLC')
      .replace(/^https:\/\/(?:www\.|m\.)?youtube\.com\//i, '')
      .replace(/\/$/, '')
      .toLowerCase()
    if (playlistId) {
      if (!/^[A-Za-z0-9_-]+$/.test(playlistId)) throw new YoutubeError('invalid playlist ID')
    } else {
      if (!/^@[\p{L}\p{N}_.·-]+$/u.test(handle)) throw new YoutubeError('invalid channel handle')
      const uploads = await cachedUploadsPlaylist(handle)
      playlistId = (
        Date.now() - uploads.fetchedAt < maxDataAge ? uploads : await loadUploadsPlaylist(handle)
      ).id
    }
    const result = await cachedPlaylistVideos(playlistId)
    return (
      Date.now() - result.fetchedAt < maxDataAge ? result : await loadPlaylistVideos(playlistId)
    ).videos
  } catch (error) {
    console.warn(
      '[YouTube] Using selected videos.',
      error instanceof YoutubeError ? error.message : 'feed unavailable',
    )
    return []
  }
})
