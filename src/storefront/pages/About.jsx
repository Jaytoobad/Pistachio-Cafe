import React, { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES } from '../config';
import { ABOUT_HERO, ABOUT_STORY } from '../data/content';
import Seo from '../components/Seo';

export default function About() {
  const galleryRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const prefersReduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = prefersReduced?.matches ? 'auto' : 'smooth';

  const slideCount = IMAGES.cafePhotos.length;

  const scrollToSlide = useCallback((index) => {
    const track = galleryRef.current;
    if (!track) return;
    const slide = track.querySelector('.cafe-gallery-item');
    if (!slide) return;
    const gap = Number.parseFloat(window.getComputedStyle(track).gap || '0') || 0;
    const step = slide.getBoundingClientRect().width + gap;
    track.scrollTo({ left: Math.max(0, Math.min(index, slideCount - 1)) * step, behavior: scrollBehavior });
  }, [slideCount, scrollBehavior]);

  const onScroll = useCallback(() => {
    const track = galleryRef.current;
    if (!track) return;
    const slide = track.querySelector('.cafe-gallery-item');
    if (!slide) return;
    const gap = Number.parseFloat(window.getComputedStyle(track).gap || '0') || 0;
    const step = slide.getBoundingClientRect().width + gap;
    const index = Math.round(track.scrollLeft / step);
    setActiveIndex((current) => {
      const next = Math.max(0, Math.min(slideCount - 1, index));
      return next === current ? current : next;
    });
  }, [slideCount]);

  const goTo = useCallback((index) => {
    setActiveIndex(index);
    scrollToSlide(index);
  }, [scrollToSlide]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);
  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  return (
    <div>
      <Seo title="About Us | Pistachio Cafe" description="About Pistachio Cafe in Spintex, Accra." />

      <section className="section">
        <div className="container about-hero-grid">
          <div className="about-copy">
            <p className="page-hero-eyebrow">{ABOUT_HERO.eyebrow}</p>
            <h1 className="page-hero-title">{ABOUT_HERO.heading}</h1>
            <p className="page-hero-desc">{ABOUT_HERO.body}</p>
            <div className="about-actions">
              <Link to="/menu" className="btn btn-primary">See the menu</Link>
              <Link to="/visit" className="btn btn-outline">Visit us</Link>
            </div>
          </div>
          <figure className="about-photo">
            <img src={IMAGES.story} alt="Pistachio Cafe coffee cups served with a cookie and pistachios." loading="eager" />
          </figure>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container about-story-copy">
          <h2>{ABOUT_STORY.title}</h2>
          <p>{ABOUT_STORY.body}</p>
          <p>{ABOUT_STORY.body2}</p>
          <p>{ABOUT_STORY.body3}</p>
          <p>{ABOUT_STORY.body4}</p>
          <Link to="/events" className="btn btn-outline">See cafe events</Link>
        </div>
      </section>

      <section className="section">
        <div className="container cafe-gallery">
          <h2 className="home-section-title">Moments at Pistachio</h2>
          <div className="cafe-gallery-slider">
            <button
              type="button"
              className="cafe-gallery-slider-prev"
              aria-label="Previous image"
              disabled={activeIndex === 0}
              onClick={goPrev}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <div className="cafe-gallery-grid" ref={galleryRef} onScroll={onScroll}>
              {IMAGES.cafePhotos.map((src, i) => (
                <figure key={i} className="cafe-gallery-item">
                  <img src={src} alt="Customers enjoying time at Pistachio Cafe." loading={i === 0 ? 'eager' : 'lazy'} />
                </figure>
              ))}
            </div>
            <button
              type="button"
              className="cafe-gallery-slider-next"
              aria-label="Next image"
              disabled={activeIndex === slideCount - 1}
              onClick={goNext}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
          <div className="cafe-gallery-slider-pagination" aria-hidden="true">
            {IMAGES.cafePhotos.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`cafe-gallery-slider-dot${i === activeIndex ? ' cafe-gallery-slider-dot--active' : ''}`}
                aria-label={`Image ${i + 1} of ${slideCount}`}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
