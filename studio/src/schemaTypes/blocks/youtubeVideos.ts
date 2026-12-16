import {PlayIcon} from '@sanity/icons'
import {defineArrayMember, defineField, defineType} from 'sanity'

const youtubeUrlPattern =
  /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)[A-Za-z0-9_-]{11}(?:[?&#/].*)?$/i

const youtubeVideo = defineArrayMember({
  name: 'youtubeVideo',
  title: 'YouTube video',
  type: 'object',
  icon: PlayIcon,
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'url',
      title: 'YouTube URL',
      type: 'url',
      description: 'Paste a youtube.com or youtu.be video URL.',
      validation: (Rule) =>
        Rule.required().custom((value) =>
          !value || youtubeUrlPattern.test(value) ? true : 'Enter a valid YouTube video URL.',
        ),
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'url'},
    prepare: ({title, subtitle}) => ({title: title || 'Untitled video', subtitle, media: PlayIcon}),
  },
})

export const youtubeVideos = defineType({
  name: 'youtubeVideos',
  title: 'YouTube videos',
  type: 'object',
  icon: PlayIcon,
  fields: [
    defineField({
      name: 'eyebrow',
      title: 'Eyebrow',
      type: 'string',
      initialValue: 'Video library',
    }),
    defineField({
      name: 'heading',
      title: 'Heading',
      type: 'string',
      initialValue: 'Insights from our team',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'videoSource',
      title: 'Video source',
      type: 'string',
      initialValue: 'automatic',
      description:
        'Automatic refreshes from YouTube and uses selected videos when the feed is unavailable.',
      options: {
        list: [
          {title: 'Automatic — Latest YouTube videos', value: 'automatic'},
          {title: 'Manual — Selected videos', value: 'manual'},
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'youtubeChannel',
      title: 'YouTube channel handle or URL',
      type: 'string',
      description: 'Defaults to @OCLawGroupLLC. Enter an @handle or a youtube.com/@handle URL.',
      hidden: ({parent}) => parent?.videoSource === 'manual' || Boolean(parent?.youtubePlaylistId),
      validation: (Rule) =>
        Rule.regex(/^(?:https:\/\/(?:www\.|m\.)?youtube\.com\/)?@[\p{L}\p{N}_.·-]+(?:\/)?$/iu),
    }),
    defineField({
      name: 'youtubePlaylistId',
      title: 'YouTube playlist ID',
      type: 'string',
      description:
        'Optional. Use this public playlist in its playlist order instead of channel uploads.',
      hidden: ({parent}) => parent?.videoSource === 'manual',
      validation: (Rule) => Rule.regex(/^[A-Za-z0-9_-]+$/),
    }),
    defineField({
      name: 'maxVideos',
      title: 'Maximum videos',
      type: 'number',
      initialValue: 3,
      description: 'Maximum number of cards to display. Defaults to three.',
      validation: (Rule) => Rule.integer().min(1).max(12),
    }),
    defineField({
      name: 'videos',
      title: 'Selected videos',
      description:
        'Cards appear in this order in manual mode and when the automatic feed is unavailable.',
      type: 'array',
      of: [youtubeVideo],
      validation: (Rule) =>
        Rule.custom((value, {parent}) =>
          (parent as {videoSource?: string})?.videoSource === 'manual' && !value?.length
            ? 'Select at least one video for manual mode.'
            : true,
        ),
    }),
    defineField({
      name: 'buttonLabel',
      title: 'Channel button label',
      type: 'string',
      initialValue: 'Visit our YouTube channel',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'channelUrl',
      title: 'YouTube channel URL',
      type: 'url',
      validation: (Rule) =>
        Rule.required()
          .uri({scheme: ['https']})
          .custom((value) => {
            if (!value) return true
            try {
              const hostname = new URL(value).hostname.replace(/^www\./, '')
              return hostname === 'youtube.com' || hostname === 'youtu.be'
                ? true
                : 'Enter a YouTube channel URL.'
            } catch {
              return 'Enter a valid URL.'
            }
          }),
    }),
    defineField({
      name: 'theme',
      title: 'Background',
      type: 'string',
      initialValue: 'light',
      options: {
        list: [
          {title: 'Light', value: 'light'},
          {title: 'Dark', value: 'dark'},
        ],
        layout: 'radio',
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'anchor',
      title: 'Section anchor',
      type: 'slug',
      options: {source: 'heading'},
    }),
  ],
  preview: {
    select: {title: 'heading', videos: 'videos'},
    prepare: ({title, videos}) => ({
      title: title || 'YouTube videos',
      subtitle: `${Array.isArray(videos) ? videos.length : 0} selected videos`,
      media: PlayIcon,
    }),
  },
})
