// Menu helpers: grouping size options and building responsive image sets.
//
// Every size is its own dish row (for example "Margarita Pizza (M)" and
// "Margarita Pizza (L)"), so the server always prices the order by dish id.
// The menu only groups them on screen, into one card with size choices.

const SIZE_PATTERN = /^(.*\S)\s+\((M|L|S|XL|1\/2 kg|1 kg)\)$/;

export function splitSize(name) {
  const match = SIZE_PATTERN.exec(String(name || ''));
  return match ? { base: match[1], size: match[2] } : { base: String(name || ''), size: null };
}

// Turns a flat dish list into display entries, keeping the original order.
// An entry with `variants` is one product offered in several sizes.
export function groupDishes(dishes) {
  const entries = [];
  const byBase = new Map();
  dishes.forEach((dish) => {
    if (!dish) return;
    const { base, size } = splitSize(dish.name);
    const key = `${dish.menu_id}::${base}`;
    if (size && byBase.has(key)) {
      byBase.get(key).variants.push({ dish, label: size });
      return;
    }
    const entry = { key: dish.id, base, dish, variants: size ? [{ dish, label: size }] : null };
    if (size) byBase.set(key, entry);
    entries.push(entry);
  });
  // A single size is not a choice, it is a label.
  entries.forEach((entry) => {
    if (entry.variants && entry.variants.length === 1) {
      entry.sizeLabel = entry.variants[0].label;
      entry.variants = null;
    }
  });
  return entries;
}

// Menu photos are saved as <name>-960.webp with a smaller <name>-480.webp
// beside them. Anything else (photos uploaded from the admin) is used as is.
export function photoSet(url) {
  if (!url) return null;
  const match = /^(\/images\/menu\/.+)-960\.webp$/.exec(url);
  if (!match) return { src: url };
  return { src: url, srcSet: `${match[1]}-480.webp 480w, ${url} 960w` };
}

export function tagsOf(dish) {
  return Array.isArray(dish.tags) ? dish.tags.map((tag) => String(tag).toLowerCase()) : [];
}
