import SeedIcon from './SeedIcon';

const WORDS = ['Coffee', 'Desserts', 'Shisha', 'Breakfast', 'Brunch', 'Bubble waffles', 'Ice cream'];

// A slow, endless ticker. The list is rendered twice so the loop has no seam,
// and the copy is hidden from screen readers because it only repeats the menu.
export default function Marquee() {
  const row = (
    <ul className="px-marquee-row">
      {WORDS.map((word) => (
        <li key={word}>
          <span>{word}</span>
          <SeedIcon size={14} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="px-marquee" aria-hidden="true">
      <div className="px-marquee-track">
        {row}
        {row}
      </div>
    </div>
  );
}
