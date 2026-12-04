import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';

// Ctrl/Cmd+K (or "/") opens a search box that jumps to any page or runs a
// common action, so staff never have to hunt through the sidebar.
export default function CommandPalette({ open, onClose, items }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((it) => `${it.label} ${it.hint || ''}`.toLowerCase().includes(q)) : items;
  }, [items, query]);

  useEffect(() => { setIndex(0); }, [query]);

  if (!open) return null;

  const run = (item) => {
    onClose();
    item?.run();
  };

  const onKeyDown = (event) => {
    if (event.key === 'Escape') onClose();
    else if (event.key === 'ArrowDown') { event.preventDefault(); setIndex((i) => Math.min(results.length - 1, i + 1)); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setIndex((i) => Math.max(0, i - 1)); }
    else if (event.key === 'Enter') { event.preventDefault(); run(results[index]); }
  };

  return (
    <div className="cmdk-overlay" role="dialog" aria-modal="true" aria-label="Search and jump" onMouseDown={onClose}>
      <div className="cmdk" onMouseDown={(e) => e.stopPropagation()} onKeyDown={onKeyDown}>
        <div className="cmdk-input">
          <Icon name="search" size="18" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page or run an action"
            aria-label="Search"
          />
          <kbd>Esc</kbd>
        </div>
        <ul className="cmdk-list">
          {results.length === 0 && <li className="cmdk-empty">Nothing matches that.</li>}
          {results.map((item, i) => (
            <li key={item.label}>
              <button type="button" className={`cmdk-item${i === index ? ' is-active' : ''}`} onMouseEnter={() => setIndex(i)} onClick={() => run(item)}>
                <span className="cmdk-icon"><Icon name={item.icon} size="16" /></span>
                <span className="cmdk-label">{item.label}</span>
                {item.hint && <span className="cmdk-hint">{item.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
