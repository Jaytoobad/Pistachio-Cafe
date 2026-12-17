import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES } from '../config';
import { ABOUT_HERO, ABOUT_STORY } from '../data/content';
import Seo from '../components/Seo';

export default function About() {
  const timerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const prefersReduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = prefersReduced?.matches;
  const slideCount = IMAGES.cafePhotos.length;

  const goTo = (index) => {
    setActiveIndex(((index % slideCount) + slideCount) % slideCount);
  };

  useEffect(() => {
    if (isReduced) return;
    timerRef.current = setInterval(() => {
      goTo((activeIndex + 1) % slideCount);
    }, 5000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeIndex, slideCount, isReduced]);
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
            <div className="cafe-gallery-grid">
              {IMAGES.cafePhotos.map((src, i) => (
                <figure
                  key={i}
                  className={`cafe-gallery-item${i === activeIndex ? ' cafe-gallery-item--active' : ''}`}
                >
                  <img src={src} alt="Customers enjoying time at Pistachio Cafe." loading="eager" />
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
