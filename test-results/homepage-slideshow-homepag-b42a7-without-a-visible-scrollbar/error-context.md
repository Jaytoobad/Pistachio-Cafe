# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: homepage-slideshow.spec.js >> homepage slideshow advances automatically and menu categories scroll without a visible scrollbar
- Location: tests\homepage-slideshow.spec.js:5:1

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator: locator('.home-hero-media img.is-active')
Expected: "/images/hero/hero-1.jpg"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveAttribute" locator('.home-hero-media img.is-active') with timeout 5000ms
  - waiting for locator('.home-hero-media img.is-active')

```

```yaml
- link "Skip to content":
  - /url: "#main"
- status: Pickup and delivery in Spintex and across Accra
- banner:
  - link "Pistachio Café home":
    - /url: /
    - img "Pistachio Café"
  - button "Open cart (0 items)"
  - button "Open menu"
- region "Quick order":
  - link "Start your order":
    - /url: /menu
- main:
  - region "Elegance you can taste":
    - paragraph: Open now, today 8AM to 11PM
    - heading "Elegance you can taste" [level=1]
    - paragraph: Coffee, desserts and shisha, made in our kitchen in Spintex, Accra.
  - region "Our menu":
    - heading "Our menu" [level=2]
    - paragraph: From breakfast to desserts and drinks. Pick a section and order online for pickup or delivery.
    - region "Menu categories":
      - button "Previous menu categories"
      - link "Starters 4 dishes":
        - /url: /menu?category=starters
      - link "Sandwiches 6 dishes":
        - /url: /menu?category=sandwiches
      - link "Manakeesh 10 dishes":
        - /url: /menu?category=manakeesh
      - link "Wraps 8 dishes":
        - /url: /menu?category=wraps
      - link "Bakery & Pastries 13 dishes":
        - /url: /menu?category=bakery-and-pastries
      - link "Kids Meal 1 dish":
        - /url: /menu?category=kids-meal
      - link "Kernels 0 dishes":
        - /url: /menu?category=kernels
      - link "Assorted Chocolates 0 dishes":
        - /url: /menu?category=assorted-chocolates
      - link "Pizzas 10 dishes":
        - /url: /menu?category=pizzas
      - link "Salads 6 dishes":
        - /url: /menu?category=salads
      - link "Espresso Coffee And More 14 dishes":
        - /url: /menu?category=espresso-coffee-and-more
      - link "Ice Drinks 7 dishes":
        - /url: /menu?category=ice-drinks
      - link "Frappe 5 dishes":
        - /url: /menu?category=frappe
      - link "Smoothies 3 dishes":
        - /url: /menu?category=smoothies
      - link "Fresh Juices 5 dishes":
        - /url: /menu?category=fresh-juices
      - link "Milkshakes 10 dishes":
        - /url: /menu?category=milkshakes
      - link "Beverages 6 dishes":
        - /url: /menu?category=beverages
      - link "Hookah 4 dishes":
        - /url: /menu?category=hookah
      - link "Crepes, Pancakes And Icecream 16 dishes":
        - /url: /menu?category=crepes-pancakes-and-icecream
      - link "Mojito 5 dishes":
        - /url: /menu?category=mojito
      - link "Healthy Picks 2 dishes":
        - /url: /menu?category=healthy-picks
      - button "Next menu categories"
  - region "Customer favourites":
    - heading "Customer favourites" [level=2]
    - article:
      - button "See details for Turkey & Cheese": Popular
      - heading "Turkey & Cheese" [level=3]
      - paragraph: Sliced Smoked turkey with cheese, mayo, corn, iceberg lettuce, and pickles
      - text: GH₵120.00
      - button "Add"
    - article:
      - button "See details for Pesto Halloumi": Popular
      - heading "Pesto Halloumi" [level=3]
      - paragraph: Grilled Halloumi with pesto sauce, tomatoes, and cucumber
      - text: GH₵100.00
      - button "Add"
    - article:
      - button "See details for Power Bowl": Popular
      - heading "Power Bowl" [level=3]
      - paragraph: Creamy Greek yogurt, crunchy granola, naturally sweet dates, seasonal fresh fruits, a mix of premium nuts, and coconut flakes
      - text: GH₵120.00
      - button "Add"
  - region "Our story":
    - heading "Our story" [level=2]
    - paragraph: Pistachio is a cafe in Spintex, Accra. We serve coffee, desserts and shisha, and we host evenings such as paint and sip. Order online for pickup or delivery, or come and sit with us.
    - link "Read our story":
      - /url: /about
    - link "Explore cafe events":
      - /url: /events
  - region "Reviews":
    - heading "Reviews" [level=2]
    - heading "Tell us how we did" [level=3]
    - paragraph: Tell us what you loved, or what we could do better.
    - text: Your name
    - textbox "Your name"
    - text: Rating
    - radiogroup "Rating":
      - button "1 star"
      - button "2 stars"
      - button "3 stars"
      - button "4 stars"
      - button "5 stars"
    - text: Your review
    - textbox "Your review"
    - button "Send review"
  - region "Visit us":
    - heading "Visit us" [level=2]
    - heading "Where we are" [level=3]
    - paragraph: Spintex, Accra, Ghana
    - paragraph:
      - link "Get directions":
        - /url: https://www.google.com/maps/search/?api=1&query=Pistachio+Cafe+Spintex+Accra
      - link "Instagram":
        - /url: https://instagram.com/pistachio.ghana
    - heading "When we are open" [level=3]
    - list:
      - listitem: Mon 8AM–11PM
      - listitem: Tue 8AM–11PM
      - listitem: Wed 8AM–11PM
      - listitem: Thu 8AM–11PM
      - listitem: Fri 8AM–11PM
      - listitem: Sat 8AM–12AM
      - listitem: Sun 8AM–12AM
- contentinfo:
  - img "Pistachio Café"
  - paragraph: Breakfast, brunch and desserts, made fresh each day.
  - paragraph: Pickup in Spintex or delivery across Accra.
  - text: Email address
  - textbox "Email address":
    - /placeholder: you@email.com
  - button "Join"
  - link "Instagram":
    - /url: https://instagram.com/pistachio.ghana
  - heading "Explore" [level=2]
  - list:
    - listitem:
      - link "Menu":
        - /url: /menu
    - listitem:
      - link "Our story":
        - /url: /about
    - listitem:
      - link "Events":
        - /url: /events
    - listitem:
      - link "Visit us":
        - /url: /visit
    - listitem:
      - link "Track an order":
        - /url: /track
  - heading "Visit" [level=2]
  - list:
    - listitem: Spintex, Accra, Ghana
    - listitem: Mon–Fri 8AM–11PM · Sat–Sun 8AM–12AM
  - text: © 2026 Pistachio Café. All rights reserved.
  - link "Privacy":
    - /url: /privacy
  - link "Terms":
    - /url: /terms
  - link "Delivery info":
    - /url: /delivery-info
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | const BASE = process.env.BASE_URL || 'http://localhost:5173';
  4  | 
  5  | test('homepage slideshow advances automatically and menu categories scroll without a visible scrollbar', async ({ page }) => {
  6  |   await page.setViewportSize({ width: 390, height: 844 });
  7  |   await page.route('**/rest/v1/**', async (route) => {
  8  |     const isOptions = route.request().method() === 'OPTIONS';
  9  |     await route.fulfill({
  10 |       status: 200,
  11 |       contentType: 'application/json',
  12 |       headers: {
  13 |         'access-control-allow-origin': '*',
  14 |         'access-control-allow-headers': 'apikey,authorization,content-type,x-client-info,prefer',
  15 |         'access-control-allow-methods': 'GET,POST,OPTIONS',
  16 |       },
  17 |       body: isOptions ? '' : '[]',
  18 |     });
  19 |   });
  20 | 
  21 |   await page.goto(BASE);
  22 |   const activeHero = page.locator('.home-hero-media img.is-active');
> 23 |   await expect(activeHero).toHaveAttribute('src', '/images/hero/hero-1.jpg');
     |                            ^ Error: expect(locator).toHaveAttribute(expected) failed
  24 |   await expect(page.getByRole('button', { name: /Pause slideshow|Play slideshow/ })).toHaveCount(0);
  25 |   await expect(activeHero).toHaveAttribute('src', '/images/hero/hero-pistachio-cup.jpg', { timeout: 8000 });
  26 | 
  27 |   await page.getByRole('button', { name: 'Previous image' }).click();
  28 |   await expect(activeHero).toHaveAttribute('src', '/images/hero/hero-1.jpg');
  29 | 
  30 |   const categoryTrack = page.locator('.home-menu-grid');
  31 |   await expect(page.locator('.home-menu-tile')).toHaveCount(4);
  32 |   await expect(categoryTrack).toHaveCSS('scrollbar-width', 'none');
  33 |   // The category track advances on its own, and resumes after a pause.
  34 |   await expect.poll(() => categoryTrack.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  35 |   await page.getByRole('button', { name: 'Next menu categories' }).click();
  36 |   await expect.poll(() => categoryTrack.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  37 | 
  38 |   const sectionTitles = page.locator('.home-section-title');
  39 |   await expect(sectionTitles.first()).toHaveCSS('text-align', 'center');
  40 |   const underlineWidth = await sectionTitles.first().evaluate((element) => (
  41 |     Number.parseFloat(window.getComputedStyle(element, '::after').width)
  42 |   ));
  43 |   expect(underlineWidth).toBeGreaterThan(0);
  44 | 
  45 |   const hasHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  46 |   expect(hasHorizontalOverflow).toBe(false);
  47 | });
  48 | 
```