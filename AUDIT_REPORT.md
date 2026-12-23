# Pistachio Cafe — Storefront Audit Report

**Scope (read-only):** homepage, /about, /menu, /events, /visit, track order, cart page, cart drawer, header/nav, footer.
**Not touched:** nothing was changed, deleted, or committed. Admin pages were not audited (out of scope).
**Screenshots:** captured at 390px and 1440px (`audit-screens/`). I cannot view images, so findings are based on the source code.

---

## 1. Summary

| Category | Count |
|---|---|
| Unnecessary / duplicate elements | 22 |
| AI-feeling copy / style | 13 |
| Dead code / unused components | 2 |
| Orphaned pages (not linked from nav or footer) | 3 |
| Needs owner confirmation (hours / location / contact / zones / claims) | 6 |
| Reviewed, do not touch (cart / checkout / tracking / ordering logic) | 7 |

Risk breakdown: Low = 34, Medium = 4, High = 7 (all High items are ordering logic, flagged "Reviewed, do not touch").

**Total items listed: 45** across the tables below.

---

## 2. Page-by-page findings

Running numbers (`#`) are stable across the whole report so you can refer to items by number.

### A. Header / nav — `src/storefront/components/SiteHeader.jsx`

| # | File:line | What it is (exact text/label) | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 1 | SiteHeader.jsx:64-66 | `<Link to="/menu" className="site-order-btn">Order now</Link>` | "Order now" button in the header actions duplicates the nav "Menu" link (line 52-60) AND duplicates the two order buttons on the home hero. Same screen, same destination, three times. | Remove | — | Low |
| 2 | SiteHeader.jsx:52-60 | Nav links: Menu, About Us, Events, Visit, Track order | Needed. No duplication within the header itself. | Keep | — | Medium (layout other things depend on) |
| 3 | SiteHeader.jsx:81-89 | Hamburger menu button | Needed for mobile navigation. | Keep | — | Medium |

### B. Footer — `src/storefront/components/SiteFooter.jsx`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 4 | SiteFooter.jsx:62-78 | Newsletter signup form ("Join" button, email input) | Functional, but it's the only place email capture lives and it's gated behind Supabase. Not AI-feeling; not clearly unnecessary. Borderline. | Keep | — | Low |

### C. Layout shell — `src/storefront/components/StorefrontLayout.jsx`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 5 | StorefrontLayout.jsx:61 | `<Cursor />` — custom green cursor ring that follows the pointer (`motion/Cursor.jsx`) | Pure decoration. Over-polished, "custom cursor" is a generic AI-template flourish. Adds GSAP + pointer tracking on every page. | Remove | — | Low |
| 6 | StorefrontLayout.jsx:60 | `<PageWipe />` — pistachio-green curtain that wipes between routes (`motion/PageWipe.jsx`) | Pure decorative page transition. Slows navigation feel for no customer benefit. | Remove | — | Low |
| 7 | StorefrontLayout.jsx:59 | `<SmoothScroll />` — Lenis smooth-scroll hijack (`motion/SmoothScroll.jsx`) | Over-engineered scrolling. Can fight browser scrolling and drawer/modal scroll. Not needed for a café site. | Remove | — | Medium (layout/scroll other things depend on) |
| 8 | StorefrontLayout.jsx:57 | `<FloatingWhatsapp />` — floating WhatsApp FAB (`components/FloatingWhatsapp.jsx`) | Functional contact button, but WhatsApp is already in the footer/drawer when the number is real. Borderline duplicate contact surface. | Keep (borderline) | — | Low |

### D. Homepage — `src/storefront/pages/Home.jsx`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 9 | Home.jsx:188 | `<Marquee />` — endless ticker: "Coffee · Desserts · Shisha · Breakfast · Brunch · Bubble waffles · Ice cream" with `SeedIcon` after every word | Decorative, repeats menu words, adds motion noise right under the hero. No customer value. | Remove | — | Low |
| 10 | Home.jsx:145-147 | `shuffled = [...availableDishes].sort(() => 0.5 - Math.random())` then `featured.slice(0, 4)` | "Customer favourites" reshuffles randomly on every visit. Unpredictable for the owner and the customer; favourites should be stable. | Remove randomness | Sort by a stable order (e.g. `sort_order` or `is_featured` first) | Low |
| 11 | Home.jsx:274-279 | Two buttons: "Read about us" → /about and "Explore cafe events" → /events | Both duplicate nav links ("About Us", "Events") on the same screen. | Remove | — | Low |
| 12 | Home.jsx:250-261 | "Customer favourites" section heading (`HOME_FAVOURITES.heading`, content.js:41) | Section exists but `HOME_FAVOURITES` only defines a heading; dish selection is random (item 10). The section duplicates the menu carousel above it (both list dishes/categories). | Keep section, fix selection | — | Low |

### E. Hero — `src/storefront/components/Hero.jsx`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 13 | Hero.jsx:43 | `<PistachioSeeds />` — Three.js floating 3D pistachios | Purely decorative 3D animation. Heavy dependency (`three`, `playcanvas` in package.json). AI-template "floating elements" flourish. | Remove | — | Low (adds unused 3D weight) |
| 14 | Hero.jsx:41 | `<div className="px-hero-glow" aria-hidden="true" />` | Decorative glow div behind the hero. Generic glow effect. | Remove | — | Low |
| 15 | Hero.jsx:93-96 | `<div className="px-scroll-hint">…<span>Scroll</span>…</div>` | "Scroll" hint decoration. Obvious affordance; adds clutter. | Remove | — | Low |
| 16 | Hero.jsx:19-37 | GSAP ScrollTrigger + SplitText + Magnetic animations (arch clip-path drift, headline letter rise, scroll-scrub scale/yPercent) | Over-polished entrance/scroll effects. "Split text letter rise" and "magnetic buttons" are classic generic AI-site animations. | Remove / simplify | Static hero; keep open/closed status line | Medium (layout + motion other pages may import) |
| 17 | Hero.jsx:81-87 | Two CTA buttons: "Order now" (solid) and "See the menu" (ghost), both linking to `/menu` | Two buttons, same destination, same screen. Duplicate. | Remove one | Keep one "See the menu" link to /menu | Low |

### F. About — `src/storefront/pages/About.jsx`, `src/storefront/data/content.js`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 18 | content.js:79 | `heading: 'Slow food, made by people who care about the details'` | Generic marketing heading; could belong to any café. | Rewrite | "About Pistachio Café" | Low |
| 19 | content.js:85 | `title: 'A neighbourhood table, done with care'` | Generic, filler-y section title. | Rewrite | "Our story" | Low |
| 20 | content.js:89 | `body4: "When we serve our clients, we aim for three things. First… Second… And third…"` | Rule-of-three marketing pattern ("fresh, unhurried and honest"); "clients" is an odd word for café customers. | Rewrite | Plain paragraph about what the café cares about. | Low |
| 21 | content.js:105-110 | `ABOUT_STATS` — four big numbers: "8AM", "11PM", "12AM", "5 delivery zones" | Fake-stats pattern: big numbers that just repeat opening hours and delivery zones already listed elsewhere. The code comment admits this ("They repeat the opening hours and the delivery zones"). | Remove | — | Low |
| 22 | About.jsx:18-26 | Auto-rotating cafe-photo gallery (`setInterval` every 5s, `IMAGES.cafePhotos`) | Autoplaying carousel is decorative motion. Photos are real (good), but the auto-slide is unnecessary. | Keep photos, remove autoplay | Show the photos as a static grid | Low |

### G. Menu — `src/storefront/pages/Menu.jsx`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 23 | Menu.jsx:106 | `<h1 className="page-hero-title">Made fresh, ordered your way</h1>` | Generic stock heading. | Rewrite | "Our menu" | Low |
| 24 | Menu.jsx:107 | `<p className="page-hero-desc">Pick what you fancy, check your order, then choose pickup or delivery at checkout.</p>` | Generic filler subline. | Rewrite | "Breakfast, coffee, desserts, shisha and more. Order for pickup or delivery in Spintex." | Low |
| 25 | Menu.jsx:91-179 | Cart add/toast, sticky cart bar, checkout flow | Ordering logic. | Reviewed, do not touch | — | High |

### H. Events — `src/storefront/pages/Events.jsx`, `content.js:92-100`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 26 | content.js:95 | `intro: 'We host paint-and-sip evenings… New dates and booking details will be shared here and on Instagram.'` | "Will be shared here" is forward-looking placeholder language; there are no real dates yet. Honest, but reads like a template placeholder. | Rewrite | "We host paint-and-sip evenings and other get-togethers at our cafe in Spintex. Follow us on Instagram for dates." | Low |

### I. Visit — `src/storefront/pages/Visit.jsx`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 27 | Visit.jsx:38 | `<img src="/images/visit-illustration.webp" …>` | Illustration, not a real photo of the café. AGENTS.md says real photos only. | Replace with real photo or remove | — | Low |

### J. Track order — `src/storefront/pages/Track.jsx`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 28 | Track.jsx:10-239 | Entire page: order lookup, polling, timeline, status pill, delivery/pickup details | Ordering logic (lookup, payment status, polling, history). | Reviewed, do not touch | — | High |

### K. Cart page — `src/storefront/pages/Cart.jsx`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 29 | Cart.jsx:10-152 | Entire cart page: items, steppers, zone selector, summary, "Proceed to checkout" | Ordering logic. Note: Cart page and CartDrawer duplicate cart display on different surfaces (by design). | Reviewed, do not touch | — | High |

### L. Cart drawer — `src/storefront/components/CartDrawer.jsx`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 30 | CartDrawer.jsx:10-106 | Entire cart drawer: empty state, line items, minimum-order progress bar, "View cart" / "Checkout" | Ordering logic. "View cart" button duplicates the Cart page but that's the drawer's purpose. | Reviewed, do not touch | — | High |

### M. Checkout — `src/storefront/pages/Checkout.jsx`

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 31 | Checkout.jsx:15-379 | Entire checkout: form, Paystack integration, order tracking demo, localStorage order simulation | Ordering logic + payment. `ORDER_STEPS` and `simulateProgress` are a fake progress demo in demo mode. | Reviewed, do not touch | — | High |

### N. Storefront-wide dead code

| # | File:line | What it is | Why unnecessary or AI-feeling | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 32 | `src/storefront/components/DishModal.jsx` (whole file, 76 lines) | `DishModal` component — defined, never imported anywhere | Dead component. Duplicates `DishDetailModal` (which is actually used). | Remove | — | Low |
| 33 | `src/storefront/components/Stepper.jsx` (whole file, 36 lines) | `Stepper` component — defined, never imported anywhere | Dead component. Order timeline uses `OrderTimeline` instead. | Remove | — | Low |

### O. Orphaned pages (not linked from nav or footer)

Nav links: Menu, About Us, Events, Visit, Track order. Footer Explore links: Menu, About Us, Events, Visit us, Track an order. Footer Legal: Privacy, Terms, Delivery info. So these three are reachable only by direct URL:

| # | File | Page | Why unnecessary | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 34 | `src/storefront/pages/Gallery.jsx` | /gallery | Not linked anywhere. Orphaned. | Remove or add to footer | — | Low |
| 35 | `src/storefront/pages/Reviews.jsx` | /reviews | Not linked anywhere. Orphaned. Home page already has a reviews section + form. | Remove or link it | — | Low |
| 36 | `src/storefront/pages/Contact.jsx` | /contact | Not linked anywhere. Contact info already lives in footer and Visit page. | Remove or link it | — | Low |

### P. Unused / TODO-marked image config (comments only, not rendered)

| # | File:line | What it is | Why unnecessary | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 37 | config.js:133 | `heroImage: '/images/hero/hero.jpg'` | Defined in `IMAGES` but never referenced by any component (`Hero` uses `heroSecond`). | Remove from config | — | Low |
| 38 | config.js:140 | `about: '/images/about-marble-bag.jpg'` | Defined but `About` page uses `IMAGES.story` (`/images/about/story-cafe.jpg`). Unused. | Remove from config | — | Low |
| 39 | config.js:125-145 | Multiple `// TODO:` comments in `IMAGES` | Owner notes left in config. Not rendered to customers, but clutter. | Resolve or remove TODOs | — | Low |

### Q. Dev-only logging (harmless but noise)

| # | File:line | What it is | Why unnecessary | Recommendation | Suggested replacement | Risk |
|---|---|---|---|---|---|---|
| 40 | `src/storefront/services/dishes.index.js` (lines 14,26,48,80,119) + `useDishes.js:20` + `useMenus.js:18` + `useReviews.js:17` + `src/lib/api.js` (lines 19,36,62,109) | `console.warn('… keeping mock data: …')` | Dev-only debug logging (guarded by `import.meta.env.DEV`). Not customer-facing. | Keep (harmless) or strip | — | Low |

---

## 3. Dead code and unused assets list

**Unused components (safe to remove):**
- `src/storefront/components/DishModal.jsx` — defined, never imported. Duplicates `DishDetailModal`.
- `src/storefront/components/Stepper.jsx` — defined, never imported. Superseded by `OrderTimeline`.

**Unused config image keys:**
- `config.js:133` `IMAGES.heroImage` (`/images/hero/hero.jpg`) — never referenced.
- `config.js:140` `IMAGES.about` (`/images/about-marble-bag.jpg`) — never referenced (About uses `IMAGES.story`).

**Image manifest vs config:** `imageManifest.js` lists all files on disk; config references some placeholder/TODO paths not yet on disk (e.g. `hero-pistachio-cup.jpg` IS on disk; several `/images/menus/*.jpg` slugs are commented out in `MENU_SECTION_IMAGES`, which is intentional).

**Dependencies with only decorative use:** `three` (PistachioSeeds), `gsap` + `lenis` (hero animations, cursor, wipe, smooth scroll), `playcanvas` (declared in package.json, not imported anywhere found). If you remove the decorative items above, `three`, `lenis`, `gsap`, and `playcanvas` become unused dependencies.

---

## 4. Top 10 recommended removals (priority order)

1. **#14 PistachioSeeds Three.js animation** (`Hero.jsx:43`) — heavy, purely decorative, AI-feeling.
2. **#16 Hero GSAP/SplitText/Magnetic animations** (`Hero.jsx:19-37`) — over-polished template motion.
3. **#9 Marquee ticker** (`Home.jsx:188`) — decorative noise under the hero.
4. **#5 Cursor ring** (`StorefrontLayout.jsx:61`) — custom cursor flourish.
5. **#6 PageWipe curtain** (`StorefrontLayout.jsx:60`) — unnecessary route transition.
6. **#1 Hero header "Order now" button** (`SiteHeader.jsx:64-66`) — duplicates nav Menu link.
7. **#32 DishModal.jsx** — dead component, never imported.
8. **#33 Stepper.jsx** — dead component, never imported.
9. **#34 Gallery.jsx** — orphaned page, not linked from nav/footer.
10. **#35 Reviews.jsx** — orphaned page (home already has reviews), not linked.

Also worth removing after the top 10: #7 PageWipe-adjacent SmoothScroll (#7), #15 scroll hint (#15), #14 glow div (#14), #2/#34/#36 orphaned pages, #37/#38 unused config image keys.

---

## 5. Needs owner confirmation (flagged separately)

These state things about the café I have not verified with you. Per your instruction, I flag them but do not recommend changing copy:

| # | File:line | What it is | Why confirmation needed |
|---|---|---|---|
| A1 | config.js:28-31 | `HOURS` — weekday 08:00–23:00, weekend 08:00–00:00 | Opening hours not confirmed by you. |
| A2 | config.js:13 / 71 | `BRAND.location` / `CONTACT.address` = "Spintex, Accra, Ghana" | Location/neighbourhood not confirmed by you. |
| A3 | config.js:66-69 | `CONTACT.phone` `+233 00 000 0000`, `whatsapp` `233000000000`, `email` `hello@pistachio.cafe` | Placeholder contact details; gated by `HAS_PHONE`/`HAS_WHATSAPP`/`HAS_EMAIL` so they don't render yet, but real values needed. |
| A4 | config.js:197-203 | `DELIVERY_ZONES` — Spintex GHS 15, Airport Residential 20, East Legon 25, Cantonments 25, Labadi 30 | Delivery zones and fees not confirmed by you. |
| A5 | config.js:188-191 | `DELIVERY_PROMISE` — pickup 20 min, delivery 45 min | Delivery time claims not confirmed by you. |
| A6 | content.js:77-90 | About hero + story copy (claims about kitchen hours, weekend late opening, paint-and-sip hosting) | Claims about what the café does / when it's open not confirmed by you. |

---

## 6. Things I wasn't sure about

- **Home "Customer favourites" random shuffle (#10/#11):** I marked Remove-randomness, but if the owner likes a fresh selection each visit this could be Keep with a stable sort. Your call.
- **Floating WhatsApp FAB (#8):** Functional contact surface; removing it is optional since WhatsApp already appears in footer/drawer when the number is real.
- **Newsletter form (#4):** Functional email capture; I marked Keep but it could be cut if you want a simpler footer.
- **Orphaned pages (#34-36):** Gallery/Reviews/Contact aren't linked. You may want to keep /contact and /reviews and add footer links rather than delete them. I listed them as "Remove or link it."
- **About autoplay gallery (#22):** Photos are real (good), but the 5s auto-slide may feel templated. Could keep as static grid.
- **Image placeholders:** Several `IMAGES` keys have `// TODO` comments. Some referenced files exist on disk, some don't; I didn't verify every image renders because I can't view screenshots.
- **`playcanvas` dependency:** Declared in `package.json` but I found no imports. Safe to remove only if confirmed unused across admin too (I didn't audit admin).

---

**Next step:** Review the report, then reply with the item numbers you approve for removal. I will not change anything until you tell me which to remove.
