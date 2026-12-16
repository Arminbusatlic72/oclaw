import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {after, test} from 'node:test'

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'server-only') return {url: 'data:text/javascript,', shortCircuit: true}
    if (specifier === 'next/cache') {
      return {
        url: 'data:text/javascript,export const unstable_cache = (load) => load',
        shortCircuit: true,
      }
    }
    return nextResolve(specifier, context)
  },
})
const {getYoutubeVideos} = await import('../lib/youtube.ts')
hooks.deregister()

const originalKey = process.env.YOUTUBE_API_KEY
const originalFetch = globalThis.fetch
after(() => {
  globalThis.fetch = originalFetch
  if (originalKey === undefined) delete process.env.YOUTUBE_API_KEY
  else process.env.YOUTUBE_API_KEY = originalKey
})

test('missing credentials skip the API', async () => {
  delete process.env.YOUTUBE_API_KEY
  let called = false
  globalThis.fetch = async () => {
    called = true
    throw new Error('unexpected fetch')
  }
  assert.deepEqual(await getYoutubeVideos(), [])
  assert.equal(called, false)
})

test('default channel resolves uploads and preserves the order of verified videos', async () => {
  process.env.YOUTUBE_API_KEY = 'mock-key'
  const requests = []
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    requests.push(url)
    assert.equal(new Headers(init?.headers).get('x-goog-api-key'), 'mock-key')
    assert.equal(url.searchParams.has('key'), false)
    if (url.pathname.endsWith('/channels')) {
      return Response.json({items: [{contentDetails: {relatedPlaylists: {uploads: 'UUexample'}}}]})
    }
    if (url.pathname.endsWith('/playlistItems')) {
      return Response.json({
        items: ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'aaaaaaaaaaa', 'ccccccccccc', 'ddddddddddd'].map(
          (videoId) => ({contentDetails: {videoId}}),
        ),
      })
    }
    return Response.json({
      items: [
        {
          id: 'ddddddddddd',
          snippet: {title: 'Private'},
          status: {privacyStatus: 'private', embeddable: true},
        },
        {
          id: 'ccccccccccc',
          snippet: {title: 'Blocked embed'},
          status: {privacyStatus: 'public', embeddable: false},
        },
        {
          id: 'aaaaaaaaaaa',
          snippet: {title: 'Título original'},
          status: {privacyStatus: 'public', embeddable: true},
        },
      ],
    })
  }
  assert.deepEqual(await getYoutubeVideos(), [
    {
      videoId: 'aaaaaaaaaaa',
      title: 'Título original',
      url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa',
    },
  ])
  assert.equal(requests[0].searchParams.get('forHandle'), '@oclawgroupllc')
  assert.equal(requests[1].searchParams.get('playlistId'), 'UUexample')
  assert.equal(
    requests[2].searchParams.get('id'),
    'aaaaaaaaaaa,bbbbbbbbbbb,ccccccccccc,ddddddddddd',
  )
  requests.length = 0
  assert.equal((await getYoutubeVideos('https://www.youtube.com/@example', 'PLexample')).length, 1)
  assert.equal(requests[0].searchParams.get('playlistId'), 'PLexample')
  assert.equal(requests.length, 2)
})

test('invalid credentials, quota errors, timeouts and empty feeds yield fallback', async () => {
  for (const response of [
    new Response(null, {status: 400}),
    new Response(null, {status: 403}),
    Response.json({items: []}),
  ]) {
    globalThis.fetch = async () => response
    assert.deepEqual(await getYoutubeVideos(undefined, 'PLexample'), [])
  }
  globalThis.fetch = async (_input, init) => {
    assert.ok(init?.signal)
    throw new DOMException('Timed out', 'TimeoutError')
  }
  assert.deepEqual(await getYoutubeVideos(undefined, 'PLexample'), [])
})

test(
  'official OC Law channel returns public embeddable videos',
  {skip: !process.env.TEST_LIVE_YOUTUBE},
  async () => {
    assert.ok(originalKey?.trim(), 'YOUTUBE_API_KEY is configured')
    process.env.YOUTUBE_API_KEY = originalKey
    globalThis.fetch = originalFetch
    const videos = await getYoutubeVideos()
    assert.ok(videos.length > 0, 'official channel returned usable videos')
    console.info(`Official channel returned ${videos.length} usable videos`)
  },
)
