# Menu import: items for your review

Source: the supplied PDF `Pistachio_Ghana.pdf` (a print of the Pistachio Ghana menu site, 16 pages).
Names, descriptions and prices were copied exactly as printed. Nothing was invented, corrected or reworded.
The PDF prints prices as "GHS"; the website shows them as GH₵ with the same numbers.

## What was imported
- 21 categories, 129 menu items, 135 orderable rows (each size is its own row so the server prices every order by dish id).
- 108 original photos extracted from the PDF at full quality and saved as optimized WebP (480px and 960px) in `public/images/menu/`.
- Kernels and Assorted Chocolates have no printed price ("Visit our store to customize your own order"), so they appear on the menu as counter items and are not orderable online.

## Photos withheld (shown without a photo until you supply the right one)
The PDF reuses one photo on several different drinks. Where the photo clearly belongs to a different product, it was not shown:
- **Latte** (Espresso Coffee And More): Photo shows an iced coffee glass, shared with Spanish Latte
- **Flavored Latte** (Espresso Coffee And More): Photo shows an iced latte, shared with three iced drinks
- **Spanish Latte** (Espresso Coffee And More): Photo shows an iced coffee glass, shared with Latte
- **White Mocha** (Espresso Coffee And More): Same hot flat-lay photo is used on six different drinks
- **Hot Chocolate** (Espresso Coffee And More): Same hot flat-lay photo is used on six different drinks
- **Iced White Mocha** (Ice Drinks): Hot-drink photo used for an iced drink
- **Iced Caramel Macchiato** (Ice Drinks): Hot-drink photo used for an iced drink
- **Caramel Frappe** (Frappe): Hot-drink photo used for a frappe
- **Strawberry Matcha Cream** (Milkshakes): Photo shows a plain strawberry shake, shared with Strawberry Cream

## Photos shared by several items (shown, but please confirm)
- Tomato + Onion, Tomato + Onion + Cheese
- Sambousek Meat, Sambousek Cheese
- Haloumi Salad, Haloumi Salad
- Espresso, Double Espresso, Espresso Macchiato
- Flat White, Cappuccino
- Latte, Spanish Latte
- Flavored Latte, Iced Latte, Iced Spanish Latte, Iced Caramel Latte
- Caramel Macchiato, White Mocha, Hot Chocolate, Iced White Mocha, Iced Caramel Macchiato, Caramel Frappe
- Americano, Iced Americano
- Iced Matcha, Matcha Cream
- Strawberry Cream, Strawberry Matcha Cream
- Sparkling Water 330ml Glass, Sparkling Water 750ml Glass
- Pistachio Royal Fold - 2 scoops, Pistachio Royal Fold - 3 scoops

## No photo in the PDF
- Cinnamon Cake (Bakery & Pastries) and Love (Hookah).

## Things in the source that look unusual (left exactly as printed)
- **Haloumi Salad** appears twice: under Salads and under Healthy Picks.
- **Zaatar, Cheese, Turkey + Cheese, Zaatar + Cheese** exist both as Manakeesh and as Wraps, with different prices.
- Three wraps (Zaatar, Cheese, Zaatar + Cheese) share the same description, "Tomato, cucumber, mint, olive".
- Kibbe is printed straight after the Manakeesh items and before the Bakery & Pastries heading, so it was kept under Manakeesh.
- Pistachio Royal Fold is two separate entries (2 scoops and 3 scoops) rather than one item with sizes.
- Strawberry Milkshake and Blueberry Milkshake are separate from the "Cream" shakes.
- Greek Salad is marked "When Available" and priced much lower (GHS 85) than the other salads.
- Items marked "When Available": shown with a "When available" label.
- Spelling as printed, e.g. "Ghanian", "Haloumi", "natchos", "pickels", "coctail", "Sanwich", "Icecream", "Redbull".
- Two small display choices to confirm: Sambousek is printed "(mini (per pc))" and is shown as "(mini, per pc)"; the chilli emoji on Mexican Salad is shown as a "Spicy" label.
- Manakeesh are printed with one size only ("L"), shown as "Size L".

## How to import
`supabase/menu-import/pistachio-menu-import.sql` only INSERTS and skips anything that already exists by name.
It never edits or deletes existing menus, dishes, prices or orders. Run it in the Supabase SQL editor after you have read this file.
