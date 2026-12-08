'use client'

import {useCallback, useEffect, useMemo, useState} from 'react'
import Image from '@/app/components/SanityImage'
import {ArrowUpRight, CalendarDays, MessageSquare} from 'lucide-react'

import type {Locale} from '@/lib/i18n'
import {HeroSliderSlide, type HeroPracticeArea} from '@/sanity/lib/types'
import {linkResolver} from '@/sanity/lib/utils'
import ResolvedLink from '@/app/components/ResolvedLink'

type HeroSliderClientProps = {
  slides: HeroSliderSlide[]
  prioritize: boolean
  locale: Locale
  layout: 'classic' | 'immigration'
  primaryCtaVariant?: 'default' | 'prominent'
  enhancedClassic: boolean
  showAwardBadge: boolean
  practiceAreas: HeroPracticeArea[]
  practiceAreasHeading: string
  autoplay: boolean
  autoplayInterval: number
  showDots: boolean
  showArrows: boolean
}

// The tall mobile crop needs more source pixels than the image box width.
const classicSizes = '(max-width: 1279px) 100vw, 60vw'

export default function HeroSliderClient({
  slides,
  prioritize,
  locale,
  layout,
  enhancedClassic,
  primaryCtaVariant,
  showAwardBadge,
  practiceAreas,
  practiceAreasHeading,
  autoplay,
  autoplayInterval,
  showDots,
  showArrows,
}: HeroSliderClientProps) {
  const preparedSlides = useMemo(() => {
    return slides
      ?.map((slide, index) => ({
        ...slide,
        id: slide._key ?? `hero-slide-${index}`,
        imageId: slide.image?.asset?._id,
        badgeId: slide.awardBadge?.asset?._id,
      }))
      .filter((slide) => slide.title || slide.subtitle || slide.description || slide.imageId)
  }, [slides])

  const [currentIndex, setCurrentIndex] = useState(0)

  const [requestedSlides, setRequestedSlides] = useState<Set<number>>(() => new Set([0]))

  const slideCount = preparedSlides.length
  const intervalMs = Math.max(1000, autoplayInterval ?? 5000)
  const isImmigration = layout === 'immigration'
  const isEnhancedClassic = layout === 'classic' && enhancedClassic
  // The semantic primary CTA gets emphasis without changing stored content or actions.
  const isProminentCta =
    (primaryCtaVariant ?? (isEnhancedClassic ? 'prominent' : 'default')) === 'prominent'
  const primaryCtaClassName = `site-button-outline site-hero-cta${
    isProminentCta
      ? ' site-button-prominent'
      : ''
  }`
  const hasPracticeAreas = layout === 'classic' && practiceAreas.length > 0
  const labels =
    locale === 'es'
      ? {
          previous: 'Mostrar diapositiva anterior',
          next: 'Mostrar diapositiva siguiente',
          slide: (number: number) => `Mostrar diapositiva ${number}`,
        }
      : {
          previous: 'Show previous slide',
          next: 'Show next slide',
          slide: (number: number) => `Show slide ${number}`,
        }

  const requestSlide = useCallback((index: number) => {
    setRequestedSlides((requested) => requested.has(index) ? requested : new Set(requested).add(index))
  }, [])

  const goToSlide = useCallback((index: number) => {
    requestSlide(index)
    setCurrentIndex(index)
  }, [requestSlide])

  useEffect(() => {
    if (
      !autoplay ||
      slideCount <= 1 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    const nextIndex = (currentIndex + 1) % slideCount
    const warmup = window.setTimeout(() => requestSlide(nextIndex), Math.max(intervalMs - 900, 500))
    const timer = window.setTimeout(() => goToSlide(nextIndex), intervalMs)

    return () => {
      window.clearTimeout(warmup)
      window.clearTimeout(timer)
    }
  }, [autoplay, currentIndex, goToSlide, intervalMs, requestSlide, slideCount])

  if (!slideCount) {
    return null
  }

  return (
    <div
      className={`relative w-full${isImmigration ? ' site-hero-immigration' : ''}${isEnhancedClassic ? ' site-hero-enhanced-classic' : ''}`}
    >
      <div
        className="site-hero-carousel-stage relative"
        role="region"
        aria-roledescription="carousel"
      >
        <div className="overflow-hidden">
          <div
            className="flex w-full transition-transform duration-700 ease-in-out"
            style={{transform: `translateX(-${currentIndex * 100}%)`}}
          >
          {preparedSlides.map((slide, index) => {
            const isActive = index === currentIndex
            const isPrimaryImage = index === 0 && prioritize
            const renderImage = isActive || requestedSlides.has(index)
            const ctaHref = linkResolver(slide.cta?.link) || slide.cta?.url
            const primaryCtaContent = isProminentCta ? (
              <>
                <CalendarDays aria-hidden="true" focusable="false" />
                <span className="site-button-prominent-label">{slide.cta?.label}</span>
                <ArrowUpRight aria-hidden="true" focusable="false" />
              </>
            ) : slide.cta?.label
            const isExternalCta = Boolean(ctaHref?.match(/^https?:\/\//))
            const secondaryCtaClassName = `site-button-outline site-button-secondary site-hero-cta${isEnhancedClassic ? ' site-hero-cta-companion' : ''}`
            const secondaryCtaContent = isEnhancedClassic ? (
              <>
                <MessageSquare aria-hidden="true" focusable="false" />
                <span>{slide.secondaryCta?.label}</span>
                <ArrowUpRight aria-hidden="true" focusable="false" />
              </>
            ) : slide.secondaryCta?.label
            const secondaryCtaHref =
              linkResolver(slide.secondaryCta?.link) || slide.secondaryCta?.url
            const isExternalSecondaryCta = Boolean(secondaryCtaHref?.match(/^https?:\/\//))
            const badgeHref = linkResolver(slide.awardBadge?.link)
            const badgeDimensions = slide.awardBadge?.asset?.metadata?.dimensions
            const badgeHeight =
              badgeDimensions?.width && badgeDimensions?.height
                ? Math.round((100 * badgeDimensions.height) / badgeDimensions.width)
                : 50
            return (
              <article
                key={slide.id}
                className="site-hero-slide w-full shrink-0"
                aria-hidden={!isActive}
                inert={!isActive}
              >
                {slide.imageId && renderImage && (
                  <div className="site-hero-image">
                    <Image
                      id={slide.imageId}
                      width={960}
                      crop={slide.image?.crop}
                      lqip={slide.imageId.endsWith('-jpg') && !slide.image?.crop ? slide.image?.asset?.metadata?.lqip : undefined}
                      alt={slide.image?.alt || slide.title || 'Hero slide image'}
                      fill
                      sizes={isImmigration ? '100vw' : classicSizes}
                      fetchPriority={isPrimaryImage ? 'high' : isActive ? undefined : 'low'}
                      loading={index === 0 && !prioritize ? 'lazy' : 'eager'}
                      quality={85}
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="site-hero-shade" />
                <div
                  aria-live="polite"
                  aria-atomic="true"
                  className={`site-hero-content${isImmigration ? ' site-hero-immigration-content' : isEnhancedClassic ? ' site-hero-enhanced-content' : ' flex flex-col gap-4'}`}
                >
                  <div
                    className={
                      isImmigration
                        ? 'site-hero-immigration-main'
                        : isEnhancedClassic
                          ? 'site-hero-enhanced-main'
                          : 'site-hero-classic-main'
                    }
                  >
                    {(isImmigration || (isEnhancedClassic && showAwardBadge)) &&
                      slide.badgeId &&
                      (badgeHref ? (
                        <a
                          href={badgeHref}
                          target={slide.awardBadge?.link?.openInNewTab ? '_blank' : undefined}
                          rel={
                            slide.awardBadge?.link?.openInNewTab ? 'noopener noreferrer' : undefined
                          }
                          className="site-hero-badge-link"
                        >
                          <Image
                            id={slide.badgeId}
                            alt={slide.awardBadge?.alt || ''}
                            width={160}
                            sizes="(max-width: 599px) min(88px, 30vw), min(100px, 30vw)"
                            quality={85}
                            loading={isPrimaryImage ? 'eager' : 'lazy'}
                            htmlWidth={100}
                            htmlHeight={badgeHeight}
                            className="site-hero-badge"
                          />
                        </a>
                      ) : (
                        <Image
                          id={slide.badgeId}
                          alt={slide.awardBadge?.alt || ''}
                          width={160}
                          sizes="(max-width: 599px) min(88px, 30vw), min(100px, 30vw)"
                          quality={85}
                          loading={isPrimaryImage ? 'eager' : 'lazy'}
                          htmlWidth={100}
                          htmlHeight={badgeHeight}
                          className="site-hero-badge"
                        />
                      ))}
                    {slide.subtitle && <span className="site-eyebrow">{slide.subtitle}</span>}
                    {slide.title && <h2 className="site-hero-title text-white">{slide.title}</h2>}
                    {(isImmigration || isEnhancedClassic) && (
                      <span className="site-hero-divider" aria-hidden="true" />
                    )}
                    {slide.description && (
                      <p className="text-lg text-white/85">{slide.description}</p>
                    )}
                    {(slide.cta?.label || slide.secondaryCta?.label) && (
                      <div className="site-hero-actions">
                        {slide.cta?.label &&
                          (slide.cta.link ? (
                            <ResolvedLink
                              link={slide.cta.link}
                              locale={locale}
                              className={primaryCtaClassName}
                            >
                              {primaryCtaContent}
                            </ResolvedLink>
                          ) : ctaHref ? (
                            <a
                              href={ctaHref}
                              target={isExternalCta ? '_blank' : undefined}
                              rel={isExternalCta ? 'noopener noreferrer' : undefined}
                              className={primaryCtaClassName}
                            >
                              {primaryCtaContent}
                            </a>
                          ) : (
                            <span
                              className={primaryCtaClassName}
                              aria-disabled="true"
                            >
                              {primaryCtaContent}
                            </span>
                          ))}
                        {slide.secondaryCta?.label &&
                          (slide.secondaryCta.link ? (
                            <ResolvedLink
                              link={slide.secondaryCta.link}
                              locale={locale}
                              className={secondaryCtaClassName}
                            >
                              {secondaryCtaContent}
                            </ResolvedLink>
                          ) : secondaryCtaHref ? (
                            <a
                              href={secondaryCtaHref}
                              target={isExternalSecondaryCta ? '_blank' : undefined}
                              rel={isExternalSecondaryCta ? 'noopener noreferrer' : undefined}
                              className={secondaryCtaClassName}
                            >
                              {secondaryCtaContent}
                            </a>
                          ) : (
                            <span
                              className={secondaryCtaClassName}
                              aria-disabled="true"
                            >
                              {secondaryCtaContent}
                            </span>
                          ))}
                      </div>
                    )}
                    {isImmigration && slide.multilingualInfo && (
                      <p className="site-hero-language">{slide.multilingualInfo}</p>
                    )}
                  </div>
                  {isImmigration && Boolean(slide.services?.length) && (
                    <aside
                      className="site-hero-services"
                      aria-label={slide.subtitle || slide.title || undefined}
                    >
                      <ul>
                        {slide.services?.filter(Boolean).map((service, serviceIndex) => (
                          <li key={`${service}-${serviceIndex}`}>
                            <span aria-hidden="true">✓</span>
                            {service}
                          </li>
                        ))}
                      </ul>
                    </aside>
                  )}
                </div>
              </article>
            )
          })}
          </div>
        </div>

        {showArrows && slideCount > 1 && (
          <>
          <button
            type="button"
            onClick={() => goToSlide((currentIndex - 1 + slideCount) % slideCount)}
            aria-label={labels.previous}
            className="absolute left-4 top-1/2 z-10 -translate-y-1/2 rounded-full border border-brand/70 bg-ink/70 p-2 text-white transition hover:bg-brand hover:text-ink"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => goToSlide((currentIndex + 1) % slideCount)}
            aria-label={labels.next}
            className="absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-full border border-brand/70 bg-ink/70 p-2 text-white transition hover:bg-brand hover:text-ink"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
          </>
        )}

        {showDots && slideCount > 1 && (
          <div className="absolute inset-x-0 bottom-6 z-10 flex justify-center gap-2">
            {preparedSlides.map((_, dotIndex) => (
              <button
                key={`dot-${dotIndex}`}
                type="button"
                aria-label={labels.slide(dotIndex + 1)}
                onClick={() => goToSlide(dotIndex)}
                className={`h-1.5 w-8 transition-all ${
                  dotIndex === currentIndex ? 'bg-brand' : 'bg-white/40'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {hasPracticeAreas && (
        <aside className="site-hero-practice-areas" aria-label={practiceAreasHeading}>
          <h3>{practiceAreasHeading}</h3>
          <ul>
            {practiceAreas.map((area) => (
              <li key={area._id}>
                <span aria-hidden="true">✓</span>
                <a href={area.href}>{area.title}</a>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  )
}
