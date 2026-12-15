'use client'

import Image from 'next/image'

import {useEffect, useId, useMemo, useRef, useState} from 'react'
import {ChevronLeft, ChevronRight, ExternalLink, Pause, Play, Star} from 'lucide-react'
import {stegaClean} from '@sanity/client/stega'
import {useReducedMotion} from 'framer-motion'

import SanityImage from '@/app/components/SanityImage'
import type {Locale} from '@/lib/i18n'
import type {GoogleReviewsPayload, PublicReview} from '@/lib/google-reviews'
import type {ExtractPageBuilderType} from '@/sanity/lib/types'

const backgroundSizes =
  '(max-width: 767px) calc(100vw - 24px), calc(100vw - 2 * clamp(24px, 3vw, 48px))'

type TestimonialsBlock = ExtractPageBuilderType<'testimonialsSection'>

type DisplayReview = {
  id: string
  authorName: string
  authorPhotoUrl?: string
  authorUrl?: string
  photo?: NonNullable<NonNullable<TestimonialsBlock['testimonials']>[number]>['photo']
  rating: number
  text: string
  detail?: string
  relativeTime?: string
  googleMapsUrl?: string
  source: 'google' | 'manual'
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()
}

function manualReviews(block: TestimonialsBlock): DisplayReview[] {
  return (block.testimonials || [])
    .filter((review) => review.quote && review.name)
    .map((review, index) => ({
      id: review._key || `manual-${index}`,
      authorName: review.name || 'Client',
      photo: review.photo,
      rating: Math.max(1, Math.min(5, Math.round(review.rating || 5))),
      text: review.quote || '',
      detail: review.role,
      googleMapsUrl: review.sourceUrl,
      source: 'manual' as const,
    }))
}

function mapGoogleReview(review: PublicReview): DisplayReview {
  return {
    id: review.id,
    authorName: review.authorName,
    authorPhotoUrl: review.authorPhotoUrl,
    authorUrl: review.authorUrl,
    rating: review.rating,
    text: review.text,
    relativeTime: review.relativeTime,
    googleMapsUrl: review.googleMapsUrl,
    source: 'google',
  }
}

function ReviewPreview({
  review,
  isActive,
  locale,
  onOpen,
}: {
  review: DisplayReview
  isActive: boolean
  locale: Locale
  onOpen: () => void
}) {
  const quote = useRef<HTMLSpanElement>(null)
  const [isClipped, setIsClipped] = useState(false)

  useEffect(() => {
    const element = quote.current
    if (!element) return

    const measure = () => setIsClipped(element.scrollHeight > element.clientHeight + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    return () => observer.disconnect()
  }, [review.text])

  return (
    <>
      <blockquote tabIndex={isActive ? 0 : -1}>
        <span ref={quote} className="testimonial-preview">“{review.text}”</span>
      </blockquote>
      {isClipped && (
        <button
          type="button"
          className="testimonial-preview-button"
          aria-haspopup="dialog"
          tabIndex={isActive ? undefined : -1}
          onClick={onOpen}
        >
          {locale === 'es' ? 'Leer la reseña completa' : 'Read full review'}
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      )}
    </>
  )
}

export default function TestimonialsSection({
  block,
  locale = 'en',
}: {
  block: TestimonialsBlock
  locale?: Locale
}) {
  const prefersReducedMotion = useReducedMotion()
  const fallbackReviews = useMemo(() => manualReviews(block), [block])
  const [googleData, setGoogleData] = useState<GoogleReviewsPayload | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [hasKeyboardFocus, setHasKeyboardFocus] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [openReview, setOpenReview] = useState<DisplayReview | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const dialogTitle = useId()
  const source = stegaClean(block.source) === 'google' ? 'google' : 'manual'
  const autoplay = stegaClean(block.autoplay) !== false
  const intervalSeconds = Number(stegaClean(block.autoplayInterval)) || 7

  useEffect(() => {
    if (source !== 'google') return

    const controller = new AbortController()
    fetch('/api/google-reviews', {signal: controller.signal, cache: 'no-store'})
      .then((response) => {
        if (!response.ok) throw new Error('Google Reviews request failed')
        return response.json() as Promise<GoogleReviewsPayload>
      })
      .then((payload) => {
        if (!controller.signal.aborted && payload.reviews?.length) setGoogleData(payload)
      })
      .catch(() => {
        // The CMS testimonials intentionally remain visible as the fallback.
      })

    return () => controller.abort()
  }, [source])

  const googleReviews = source === 'google' && googleData?.reviews.length ? googleData : null
  const reviews = googleReviews ? googleReviews.reviews.map(mapGoogleReview) : fallbackReviews
  const {placeRating, reviewCount, reviewsUrl, googleMapsUrl} = googleReviews ?? {}
  const googleLink = reviewsUrl || googleMapsUrl
  const numberLocale = locale === 'es' ? 'es-US' : 'en-US'
  const normalizedIndex = reviews.length ? activeIndex % reviews.length : 0
  const activeReview = reviews[normalizedIndex]
  const canAutoplay = autoplay && !prefersReducedMotion && reviews.length > 1
  const isRotating = canAutoplay && !hasKeyboardFocus && !isPaused && !openReview

  useEffect(() => {
    if (openReview && !dialog.current?.open) dialog.current?.showModal()
  }, [openReview])

  useEffect(() => {
    if (!isRotating) return
    const timer = window.setTimeout(
      () => setActiveIndex((current) => (current + 1) % reviews.length),
      intervalSeconds * 1000,
    )
    return () => window.clearTimeout(timer)
  }, [intervalSeconds, isRotating, normalizedIndex, reviews.length])

  if (!activeReview) return null

  const showPrevious = () =>
    setActiveIndex((current) => (current - 1 + reviews.length) % reviews.length)
  const showNext = () => setActiveIndex((current) => (current + 1) % reviews.length)
  return (
    <section
      className="testimonials-section"
      aria-label={block.accessibleLabel || 'Client testimonials'}
      onFocusCapture={(event) => setHasKeyboardFocus(event.target.matches(':focus-visible'))}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasKeyboardFocus(false)
      }}
    >
      <div className="testimonials-frame">
        {block.backgroundImage?.asset?._id ? (
          <SanityImage
            id={block.backgroundImage.asset._id}
            alt={block.backgroundImage.alt || ''}
            width={1200}
            sizes={backgroundSizes}
            crop={block.backgroundImage.crop}
            hotspot={block.backgroundImage.hotspot}
            mode="cover"
            className="testimonials-background"
          />
        ) : (
          <Image
            src="/images/testimonial-lady-justice.png"
            alt=""
            fill
            sizes={backgroundSizes}
            className="testimonials-background object-right"
          />
        )}
        <div className="testimonials-shade" aria-hidden="true" />

        <div className="testimonials-content">
          {googleReviews && (placeRating != null || reviewCount != null || googleLink) && (
            <div className="testimonials-google-summary">
              {(placeRating != null || reviewCount != null) && (
                <p>
                  {placeRating != null && (
                    <strong>
                      <Star size={15} fill="currentColor" aria-hidden="true" />
                      {placeRating.toLocaleString(numberLocale, {maximumFractionDigits: 1})}
                      {locale === 'es' ? ' de 5' : ' out of 5'}
                    </strong>
                  )}
                  {reviewCount != null && (
                    <span>
                      {reviewCount.toLocaleString(numberLocale)}{' '}
                      {locale === 'es'
                        ? reviewCount === 1 ? 'valoración en Google' : 'valoraciones en Google'
                        : reviewCount === 1 ? 'Google rating' : 'Google ratings'}
                    </span>
                  )}
                </p>
              )}
              {googleLink && (
                <a href={googleLink} target="_blank" rel="noreferrer">
                  {locale === 'es' ? 'Ver reseñas en Google' : 'See all reviews on Google'}
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </div>
          )}
          <div className="sr-only" aria-live={isRotating ? 'off' : 'polite'} aria-atomic="true">
            Testimonial {normalizedIndex + 1} of {reviews.length}: {activeReview.text}
          </div>

          <div className="testimonials-slides">
            {reviews.map((review, index) => {
              const isActive = index === normalizedIndex
              const isGoogle = review.source === 'google'

              return (
                <article
                  key={review.id}
                  className={`testimonial-slide${isActive ? ' is-active' : ''}`}
                  aria-hidden={isActive ? undefined : true}
                >
                  <div className="testimonial-author">
                    {review.authorPhotoUrl ? (
                      // Google supplies this avatar together with the required author attribution.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={review.authorPhotoUrl}
                        alt=""
                        width={36}
                        height={36}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    ) : review.photo?.asset?._id ? (
                      <SanityImage
                        id={review.photo.asset._id}
                        alt={review.photo.alt || ''}
                        width={72}
                        height={72}
                        sizes="36px"
                        crop={review.photo.crop}
                        hotspot={review.photo.hotspot}
                        mode="cover"
                      />
                    ) : (
                      <span className="testimonial-initials" aria-hidden="true">
                        {initials(review.authorName)}
                      </span>
                    )}

                    <div>
                      {review.authorUrl ? (
                        <a
                          href={review.authorUrl}
                          target="_blank"
                          rel="noreferrer"
                          tabIndex={isActive ? undefined : -1}
                        >
                          {review.authorName}
                        </a>
                      ) : (
                        <strong>{review.authorName}</strong>
                      )}
                      {(review.detail || review.relativeTime) && (
                        <p>{review.detail || review.relativeTime}</p>
                      )}
                    </div>
                  </div>

                  <ReviewPreview
                    review={review}
                    isActive={isActive}
                    locale={locale}
                    onOpen={() => setOpenReview(review)}
                  />

                  {isGoogle && review.googleMapsUrl ? (
                    <a
                      className="testimonial-source-link"
                      href={review.googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      tabIndex={isActive ? undefined : -1}
                    >
                      View review on Google Maps <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  ) : null}

                  {isGoogle ? (
                    <div className="testimonials-google-attribution">
                      <span>Google Maps</span>
                      <small>
                        {googleData?.orderingNotice ||
                          'Google Reviews are shown in relevance order.'}
                      </small>
                    </div>
                  ) : null}
                  <div
                    className="testimonials-stars"
                    role="img"
                    aria-label={
                      locale === 'es'
                        ? `${review.rating} de 5 estrellas`
                        : `${review.rating} out of 5 stars`
                    }
                  >
                    {Array.from({length: 5}, (_, starIndex) => (
                      <Star
                        key={starIndex}
                        size={15}
                        aria-hidden="true"
                        fill={starIndex < review.rating ? 'currentColor' : 'transparent'}
                      />
                    ))}
                  </div>
                </article>
              )
            })}
          </div>

          {reviews.length > 1 ? (
            <div className="testimonials-controls">
              {canAutoplay && (
                <button
                  type="button"
                  onClick={() => {
                    if (isPaused) setHasKeyboardFocus(false)
                    setIsPaused(!isPaused)
                  }}
                  aria-label={
                    isPaused ? 'Resume testimonial autoplay' : 'Pause testimonial autoplay'
                  }
                >
                  {isPaused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                </button>
              )}
              <button type="button" onClick={showPrevious} aria-label="Previous testimonial">
                <ChevronLeft aria-hidden="true" />
              </button>
              <div className="testimonials-dots" role="group" aria-label="Choose testimonial">
                {reviews.map((review, index) => (
                  <button
                    type="button"
                    key={review.id}
                    className={index === normalizedIndex ? 'is-active' : ''}
                    onClick={() => setActiveIndex(index)}
                    aria-label={`Show testimonial ${index + 1} of ${reviews.length}`}
                    aria-current={index === normalizedIndex ? 'true' : undefined}
                  />
                ))}
              </div>
              <button type="button" onClick={showNext} aria-label="Next testimonial">
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
      <dialog
        ref={dialog}
        className="testimonial-dialog"
        aria-labelledby={dialogTitle}
        onClose={() => setOpenReview(null)}
      >
        {openReview && (
          <>
            <div className="testimonial-dialog-header">
              <h2 id={dialogTitle}>{openReview.authorName}</h2>
              <form method="dialog">
                <button type="submit">{locale === 'es' ? 'Cerrar' : 'Close'}</button>
              </form>
            </div>
            <p className="testimonial-dialog-rating">
              {locale === 'es'
                ? `${openReview.rating} de 5 estrellas`
                : `${openReview.rating} out of 5 stars`}
            </p>
            <blockquote>“{openReview.text}”</blockquote>
            {openReview.source === 'google' && openReview.googleMapsUrl && (
              <a
                className="testimonial-source-link"
                href={openReview.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
              >
                {locale === 'es' ? 'Ver reseña en Google Maps' : 'View review on Google Maps'}
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
          </>
        )}
      </dialog>
    </section>
  )
}
