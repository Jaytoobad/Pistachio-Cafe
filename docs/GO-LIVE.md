# Going live: step by step

Nothing here deploys by itself. You stay in control at every step.

## 1. Try it on your computer
1. Unzip the folder and open a terminal inside `Pistachio-Cafe`.
2. `npm install` (this adds two small packages: `lenis` for smooth scrolling and a new heading font).
3. `npm run dev` and open the address it prints. Click through the home page, menu, cart, tracking and events.
4. `npm run build` should finish with "built in". If it does not, stop and send me the message.

Your `.env` file and Supabase keys are not part of this package and do not change.

## 2. Put it on GitHub without touching the live site
1. In the repository, create a new branch, for example `redesign`.
2. Copy the unzipped files over the repository files (keep your own `.env`), then commit and push the branch.
3. Vercel automatically builds every branch and gives it its own private preview address. Open it and check the site.
   The live site is unchanged until you merge.

## 3. Bring in the menu (optional, but needed to show the PDF menu on the live site)
The photos and menu code ship with the site. The menu items themselves live in your Supabase database.
1. Read `docs/menu-import/REVIEW.md` (items that need your decision are listed there).
2. In Supabase, open the SQL editor, paste `supabase/menu-import/pistachio-menu-import.sql` and run it.
   It only adds rows and skips anything that already exists by name. It never edits or deletes.
3. Open Admin, Menus and Dishes to check the result. Adjust anything from there.

## 4. Turn on Events management (optional)
Run `supabase/optional/20261128_events.sql` once in the SQL editor, then use Admin, Events.
Until then the Events page shows its normal "no upcoming events" message.

## 5. Go live
1. When the Vercel preview looks right, merge the branch into `main` on GitHub. Vercel deploys it.
2. Place one small test order on the live site (pickup first), watch it arrive in Admin, and open the tracking page for it.

## If something looks wrong
In Vercel, open Deployments, find the previous deployment and choose "Promote to Production" (instant rollback).
Menu import and events SQL only add data, so they do not need to be undone.
