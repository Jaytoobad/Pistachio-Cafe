import { IMAGES, CONTACT, hoursForDay, hoursSummary } from '../config';
import { useHours } from '../hooks/useHours';
import { ABOUT_STORY } from '../data/content';
import Seo from '../components/Seo';
import './about.css';

const GOALS = [
  ['Food made with care', 'Food that tastes like it was made for someone you care about: fresh, unhurried and honest.'],
  ['Service that remembers you', 'Warm service that remembers your name and your usual order.'],
  ['A place in the neighbourhood', 'A space that feels like it belongs here, with a seat for you whenever you come.'],
];

const VALUES = [
  ['Hospitality first', 'We built Pistachio around one idea: a place where you can slow down and be looked after.'],
  ['Made to order', 'Most of our plates are prepared to order. It can take a little longer, and it keeps food fresh.'],
  ['All day, every day', 'Breakfast through brunch, coffee and desserts, then shisha into the evening.'],
  ['Room for everyone', 'Come alone with a book or bring a whole table of friends.'],
];

const ICONS = [
  'M12 2v20M2 12h20',
  'M20 6L9 17l-5-5',
  'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
];
const VALUE_ICONS = [
  'M12 21C7 17 3 13.5 3 9.5A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9 3.5c0 4-4 7.5-9 11.5z',
  'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 3',
  'M3 3v18h18M18.4 8.4l-5 5-3-3-4 4',
  'M12 2 3 7v6c0 5 4 8.5 9 9 5-.5 9-4 9-9V7l-9-5z',
];
const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d={d} /></svg>
);

export default function About() {
  useHours();
  const faqs = [
    ['When are you open?', hoursSummary()],
    ['Where can I find you?', `We are in ${CONTACT.address}. The Visit page has directions.`],
    ['Why can food take a little while?', 'Most of our plates are prepared to order, so they reach you fresh.'],
    ['Do you host events?', 'Yes. We host paint-and-sip evenings and other get-togethers. The Events page lists upcoming dates.'],
    ['Can I order online?', 'Online ordering is not live yet. You can browse the menu here and order at the counter.'],
  ];

  return (
    <div className="ab">
      <Seo title="About Us | Pistachio Cafe" description="About Pistachio Cafe in Spintex, Accra: our goals, values and story." />

      <section className="ab-hero">
        <div className="container">
          <p className="ab-eyebrow">{ABOUT_STORY.title}</p>
          <h1>Made for slowing down</h1>
          <p className="ab-lede">A neighbourhood kitchen in Spintex, serving breakfast, brunch, coffee, desserts and shisha.</p>
        </div>
      </section>

      <section className="ab-section">
        <div className="container ab-intro">
          <div>
            <h2>What we&rsquo;re working toward</h2>
            <p className="ab-sub">We want to be the place people trust for a good plate and a warm welcome.</p>
            <ul className="ab-goals">
              {GOALS.map(([title, text], i) => (
                <li key={title}>
                  <Icon d={ICONS[i]} />
                  <div><h3>{title}</h3><p>{text}</p></div>
                </li>
              ))}
            </ul>
          </div>
          <figure className="ab-media">
            <img src={IMAGES.story} alt="Pistachio Cafe coffee cups served with a cookie and pistachios." />
          </figure>
        </div>
      </section>

      <section className="ab-section">
        <div className="container">
          <h2>What we hold onto</h2>
          <p className="ab-sub">The things that stay the same.</p>
          <div className="ab-values">
            {VALUES.map(([title, text], i) => (
              <article key={title}><Icon d={VALUE_ICONS[i]} /><h3>{title}</h3><p>{text}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section className="ab-section ab-alt">
        <div className="container ab-narrow">
          <h2>A few common questions</h2>
          {faqs.map(([question, answer], i) => (
            <details key={question} open={i === 0}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="ab-section">
        <div className="container">
          <h2>Moments at Pistachio</h2>
          <div className="ab-moments">
            {IMAGES.cafePhotos.map((src) => (
              <figure key={src}><img src={src} alt="Moments at Pistachio Cafe." loading="lazy" /></figure>
            ))}
          </div>
        </div>
      </section>

    </div>
  );
}
