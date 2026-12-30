import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IMAGES,
  MENU_SECTION_IMAGES,
  accraNow,
  hoursForDay,
} from '../config';
import {
  HOME_FAVOURITES,
  HOME_HERO,
  HOME_MENU,
  HOME_REVIEWS,
  HOME_STORY,
} from '../data/content';
import { useCart } from '../context/CartContext';
import { useToast } from '../../lib/context/ToastContext';
import { imageExists, localImageExists } from '../lib/images';
import { useDishes } from '../hooks/useDishes';
import { useMenus } from '../hooks/useMenus';
import { useReviews } from '../hooks/useReviews';
import { useHours } from '../hooks/useHours';
import { currentStoreStatus } from '../hooks/useStoreStatus';
import { submitReview } from '../services/reviews';
import DishCard from '../components/DishCard';
import Hero from '../components/Hero';
import DishDetailModal from '../components/DishDetailModal';
import PreviewModal from '../components/PreviewModal';
import ReviewCard from '../components/ReviewCard';
import StarRating from '../components/StarRating';
import useDocumentTitle from '../../lib/hooks/useDocumentTitle';
import PageLoader from '../../lib/components/PageLoader';

// Monday first, then Sunday last, the way a cafe hours board reads.

export default function Home() {
  useDocumentTitle('Pistachio Caf\u00e9 \u2014 Breakfast, brunch and dessert in Spintex');

  const { add } = useCart();
  const { showToast } = useToast();
  const { dishes, loading: dishesLoading, error: dishesError, retry: retryDishes } = useDishes();
  const { menus, loading: menusLoading, error: menusError, retry: retryMenus } = useMenus();
  const { reviews } = useReviews();

  const loading = dishesLoading || menusLoading;
  const error = dishesError || menusError;

  const [quickView, setQuickView] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [reviewName, setReviewName] = useState('');

  const handlePreview = (src, label) => {
    setPreviewImage({ src, label });
  };
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const now = accraNow();
  const status = currentStoreStatus();
  const todayIndex = now.getDay();
  useHours();
  const todayHours = hoursForDay(todayIndex);

  const storyPhoto = imageExists(IMAGES.homeStory) ? IMAGES.homeStory : null;
  const menuCarouselRef = useRef(null);

  // Sections fade up as they scroll into view. The hidden state is only applied
  // once this has run, so content never stays invisible if scripting fails.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return undefined;
    const sections = Array.from(document.querySelectorAll('.home-section'));
    document.documentElement.classList.add('js-reveal');
    const io = new window.IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.08 });
    sections.forEach((el) => io.observe(el));
    return () => { io.disconnect(); document.documentElement.classList.remove('js-reveal'); };
  }, []);

  const scrollMenuCategories = (direction) => {
    const carousel = menuCarouselRef.current;
    const tile = carousel?.querySelector('.home-menu-tile');
    if (!carousel || !tile) return;
    const gap = Number.parseFloat(window.getComputedStyle(carousel).columnGap) || 0;
    carousel.scrollBy({ left: direction * (tile.getBoundingClientRect().width + gap), behavior: 'smooth' });
  };

  // Autoplay the menu category track, but pause whenever the user touches it
  // so a swipe, a wheel flick or an arrow click stays under their control.
  useEffect(() => {
    const carousel = menuCarouselRef.current;
    if (!carousel) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let timer = null;
    let resumeTimer = null;
    let paused = false;

    const advance = () => {
      const tiles = carousel.querySelectorAll('.home-menu-tile');
      if (tiles.length < 2) return;
      const tile = tiles[0];
      const gap = Number.parseFloat(window.getComputedStyle(carousel).columnGap) || 0;
      const step = tile.getBoundingClientRect().width + gap;
      const maxScroll = carousel.scrollWidth - carousel.clientWidth;
      const next = carousel.scrollLeft + step;
      if (next >= maxScroll - 1) {
        carousel.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        carousel.scrollBy({ left: step, behavior: 'smooth' });
      }
    };

    const start = () => {
      window.clearInterval(timer);
      timer = window.setInterval(advance, 4500);
    };

    const pause = () => {
      paused = true;
      window.clearInterval(timer);
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => { paused = false; start(); }, 4000);
    };

    const onUserInput = (event) => {
      // Ignore events that come from the arrow buttons themselves.
      if (event.target.closest('.home-menu-carousel-arrow')) return;
      pause();
    };

    start();
    carousel.addEventListener('scroll', onUserInput, { passive: true });
    carousel.addEventListener('wheel', onUserInput, { passive: true });
    carousel.addEventListener('touchstart', onUserInput, { passive: true });
    carousel.addEventListener('mousedown', onUserInput);

    return () => {
      window.clearInterval(timer);
      window.clearTimeout(resumeTimer);
      carousel.removeEventListener('scroll', onUserInput);
      carousel.removeEventListener('wheel', onUserInput);
      carousel.removeEventListener('touchstart', onUserInput);
      carousel.removeEventListener('mousedown', onUserInput);
    };
  }, []);

  const visibleMenus = menus ? menus.filter((menu) => menu.is_visible !== false) : [];

  // Customer favourites: featured dishes first, then stable sort_order, up to four.
  const availableDishes = dishes ? dishes.filter((d) => d && d.is_available !== false && !d.is_hidden) : [];
  const featured = availableDishes.length > 0
    ? [...availableDishes]
        .sort((a, b) => {
          if (a.is_featured === b.is_featured) return (a.sort_order || 0) - (b.sort_order || 0);
          return b.is_featured ? 1 : -1;
        })
        .slice(0, 4)
    : [];

  // Only approved reviews, and only the ones with a quote to read.
  const visibleReviews = reviews ? reviews.filter((review) => String(review.comment || '').trim()) : [];

  const handleAdd = (dish, qty) => {
    add({ id: dish.id, name: dish.name, price: dish.price, image_url: dish.image_url || null }, qty);
    showToast(`${dish.name} added to cart`);
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    setReviewError('');

    if (!reviewName.trim() || !reviewRating || !reviewText.trim()) {
      setReviewError(HOME_REVIEWS.missing);
      return;
    }

    setReviewBusy(true);
    try {
      await submitReview({
        customer_name: reviewName.trim(),
        rating: reviewRating,
        comment: reviewText.trim(),
      });
      setReviewName('');
      setReviewRating(0);
      setReviewText('');
      showToast(HOME_REVIEWS.success);
    } catch (err) {
      setReviewError(HOME_REVIEWS.error);
    } finally {
      setReviewBusy(false);
    }
  };

  if (error) {
    return (
      <div className="page">
        <div className="page-header"><h1>Pistachio Caf\u00e9</h1></div>
        <p className="empty-state">We couldn't load the menu. <button className="btn btn-outline" onClick={() => { retryDishes(); retryMenus(); }}>Try again</button></p>
      </div>
    );
  }
  if (loading) return <PageLoader />;

  return (
    <div className="home-page">
      {/* 1. Hero */}
      <Hero status={status} todayHours={todayHours} />

      {/* 2. Our menu */}
      <section className="home-section" aria-labelledby="home-menu-title">
        <div className="container">
          <div className="home-section-head">
            <h2 id="home-menu-title" className="home-section-title">{HOME_MENU.heading}</h2>
            <p>{HOME_MENU.intro}</p>
          </div>
          <div className="home-menu-carousel" role="region" aria-label={HOME_MENU.carouselLabel}>
            <button
              type="button"
              className="home-menu-carousel-arrow"
              aria-label={HOME_MENU.previousCategories}
              onClick={() => scrollMenuCategories(-1)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <div className="home-menu-grid" ref={menuCarouselRef} tabIndex={0} aria-label={HOME_MENU.carouselLabel}>
            {visibleMenus.map((menu) => {
              const count = dishes ? dishes.filter((dish) => dish.menu_id === menu.id).length : 0;
              const photoPath = MENU_SECTION_IMAGES[menu.slug] || `/images/menus/${menu.slug}.jpg`;
              // Prefer a photo made for the category, then the first dish photo in it.
              const dishPhoto = dishes ? (dishes.find((dish) => dish.menu_id === menu.id && dish.image_url) || {}).image_url : null;
              const smallDishPhoto = dishPhoto ? dishPhoto.replace('-960.webp', '-480.webp') : null;
              const photo = localImageExists(photoPath) ? photoPath : (smallDishPhoto && localImageExists(smallDishPhoto) ? smallDishPhoto : null);
              return (
                <Link key={menu.id} to={`/menu?category=${menu.slug}`} className="home-menu-tile">
                  <span className="home-menu-tile-media">
                    {photo ? (
                      <img src={photo} alt="" loading="lazy" />
                    ) : (
                      <span className="home-menu-tile-tint" aria-hidden="true" />
                    )}
                  </span>
                  <span className="home-menu-tile-body">
                    <span className="home-menu-tile-name">{menu.name}</span>
                    <span className="home-menu-tile-count">
                      {count} {count === 1 ? 'dish' : 'dishes'}
                    </span>
                  </span>
                </Link>
              );
            })}
            </div>
            <button
              type="button"
              className="home-menu-carousel-arrow"
              aria-label={HOME_MENU.nextCategories}
              onClick={() => scrollMenuCategories(1)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* 3. Customer favourites */}
      <section className="home-section home-section-alt" aria-labelledby="home-favourites-title">
        <div className="container">
          <div className="home-section-head">
            <h2 id="home-favourites-title" className="home-section-title">{HOME_FAVOURITES.heading}</h2>
          </div>
          <div className="dish-grid">
            {featured.map((dish) => (
              <DishCard key={dish.id} dish={dish} onAdd={handleAdd} onQuickView={setQuickView} onPreview={handlePreview} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Our story */}
      <section className="home-section" aria-labelledby="home-story-title">
        <div className="container home-story">
          <div className="home-story-media">
            {storyPhoto && (
              <img src={storyPhoto} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
            )}
          </div>
            <div className="home-story-text">
              <h2 id="home-story-title" className="home-section-title">{HOME_STORY.heading}</h2>
              <p>{HOME_STORY.body}</p>
            </div>
        </div>
      </section>

      {/* 5. Reviews */}
      <section className="home-section home-section-alt" aria-labelledby="home-reviews-title">
        <div className="container">
          <div className="home-section-head">
            <h2 id="home-reviews-title" className="home-section-title">{HOME_REVIEWS.heading}</h2>
          </div>

          {visibleReviews.length > 0 && (
            <div className="home-review-grid">
              {visibleReviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          )}

          <form className="home-review-form" onSubmit={handleReviewSubmit}>
            <h3>{HOME_REVIEWS.formHeading}</h3>
            <p className="home-review-form-intro">{HOME_REVIEWS.formIntro}</p>

            <div className="home-review-field">
              <label htmlFor="review-name">{HOME_REVIEWS.nameLabel}</label>
              <input
                id="review-name"
                name="customer_name"
                type="text"
                value={reviewName}
                onChange={(event) => setReviewName(event.target.value)}
                autoComplete="name"
              />
            </div>

            <div className="home-review-field">
              <span className="home-review-label" id="review-rating-label">{HOME_REVIEWS.ratingLabel}</span>
              <StarRating value={reviewRating} onChange={setReviewRating} />
            </div>

            <div className="home-review-field">
              <label htmlFor="review-text">{HOME_REVIEWS.reviewLabel}</label>
              <textarea
                id="review-text"
                name="comment"
                rows={4}
                value={reviewText}
                onChange={(event) => setReviewText(event.target.value)}
              />
            </div>

            {reviewError && <p className="home-review-error" role="alert">{reviewError}</p>}

            <div className="home-review-submit">
              <button type="submit" className="btn-cafe btn-cafe-primary" disabled={reviewBusy}>
                {reviewBusy ? HOME_REVIEWS.sending : HOME_REVIEWS.submit}
              </button>
            </div>
          </form>
        </div>
      </section>

      {quickView && (
        <DishDetailModal
          open={!!quickView}
          dish={quickView}
          onClose={() => setQuickView(null)}
          onAdd={(dish, qty) => {
            handleAdd(dish, qty);
          }}
        />
      )}
      {previewImage && (
        <PreviewModal isOpen={true} onClose={() => setPreviewImage(null)} src={previewImage.src} alt={previewImage.label} />
      )}
    </div>
  );
}
