import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, CornerDownLeft, ChevronRight } from 'lucide-react';
import { getSearchableNavigationItems } from '../../config/menuConfig';

export default function GlobalSearch({ isOpen, onClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const allItems = useMemo(() => getSearchableNavigationItems(), []);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return allItems;
    }
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(trimmed) ||
        item.hierarchy.join(' ').toLowerCase().includes(trimmed)
    );
  }, [allItems, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isOpen) {
    return null;
  }

  function handleClose() {
    setQuery('');
    setActiveIndex(0);
    onClose();
  }

  function handleSelect(item) {
    navigate(item.path);
    handleClose();
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      handleClose();
      return;
    }

    if (results.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = results[activeIndex];
      if (target) {
        handleSelect(target);
      }
    }
  }

  return (
    <div
      className="search-backdrop no-print"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global Navigation Search"
    >
      <div className="search-palette" onClick={(e) => e.stopPropagation()}>
        <div className="search-input-row">
          <Search size={18} className="search-input-icon" />
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            placeholder="Search modules, sub-modules, or screens..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          {query && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search text"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className="search-clear-btn"
            onClick={handleClose}
            aria-label="Close search"
            title="Close search (Esc)"
          >
            <X size={16} />
          </button>
        </div>

        <div className="search-results" role="listbox">
          {results.length === 0 ? (
            <div className="search-empty">
              No modules found matching “{query.trim()}”.
            </div>
          ) : (
            results.map((item, index) => {
              const isSelected = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`search-result-item ${isSelected ? 'search-result-item-active' : ''}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setActiveIndex(index)}
                >
                  <div className="search-result-main">
                    <span className="search-result-label">{item.label}</span>
                    <div className="search-result-hierarchy">
                      {item.hierarchy.map((segment, idx) => (
                        <span key={`${item.id}-${idx}`} className="search-hierarchy-segment">
                          {idx > 0 && <ChevronRight size={12} />}
                          <span>{segment}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="search-result-meta">
                    <span className="search-level-badge">{item.level}</span>
                    {isSelected && <CornerDownLeft size={14} />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="search-footer">
          <span>↑↓ Navigate</span>
          <span>Enter Open</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  );
}