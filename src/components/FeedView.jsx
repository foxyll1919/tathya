import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Heart, Share2, Plus, MoreHorizontal, Sparkles } from 'lucide-react';

const AUTO_ADVANCE_MS = 5000;
const TICK_MS = 50;
/* Instagram-style stories cap the visible segments; beyond that the bar
   becomes unreadable slivers. We show a window around the active quote. */
const MAX_SEGMENTS = 10;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return undefined;
    const onChange = (event) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function useDocumentHidden() {
  const [hidden, setHidden] = useState(
    () => typeof document !== 'undefined' && document.hidden
  );

  useEffect(() => {
    const onVisibilityChange = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  return hidden;
}

export default function FeedView({
  quotes,
  activeQuoteIndex,
  setActiveQuoteIndex,
  favoritesOnly,
  setFavoritesOnly,
  onOpenMenu,
  onToggleFavorite,
  onOpenShare,
  onOpenAdd
}) {
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const touchStartTime = useRef(0);
  const elapsedRef = useRef(0);
  const touchHandledRef = useRef(false); // Guard against double-fire (touchend + synthetic mouseup)

  const prefersReducedMotion = usePrefersReducedMotion();
  const documentHidden = useDocumentHidden();

  const filteredQuotes = favoritesOnly ? quotes.filter((q) => q.favorite) : quotes;

  // Sync index if the filtered list shrinks under the current position.
  useEffect(() => {
    if (activeQuoteIndex >= filteredQuotes.length && filteredQuotes.length > 0) {
      setActiveQuoteIndex(filteredQuotes.length - 1);
    }
  }, [filteredQuotes.length, activeQuoteIndex, setActiveQuoteIndex]);

  const handleNextQuote = useCallback(() => {
    setProgress(0);
    if (filteredQuotes.length <= 1) return;
    setActiveQuoteIndex((prev) => (prev + 1) % filteredQuotes.length);
  }, [filteredQuotes.length, setActiveQuoteIndex]);

  const handlePrevQuote = useCallback(() => {
    setProgress(0);
    if (filteredQuotes.length <= 1) return;
    setActiveQuoteIndex((prev) => (prev - 1 + filteredQuotes.length) % filteredQuotes.length);
  }, [filteredQuotes.length, setActiveQuoteIndex]);

  // Auto-advance. Suspends when the tab is hidden, when the reader has asked
  // for reduced motion, and while the reader is holding the card.
  const autoAdvance =
    isPlaying && !prefersReducedMotion && !documentHidden && filteredQuotes.length > 1;

  // A new card starts its own timer; pausing (hold, hidden tab, reduced
  // motion) freezes it so resuming continues from where it stopped.
  useEffect(() => {
    elapsedRef.current = 0;
    setProgress(0);
  }, [activeQuoteIndex]);

  useEffect(() => {
    if (!autoAdvance) return undefined;

    const id = setInterval(() => {
      elapsedRef.current += TICK_MS;
      const pct = (elapsedRef.current / AUTO_ADVANCE_MS) * 100;
      if (pct >= 100) {
        handleNextQuote();
        return;
      }
      setProgress(pct);
    }, TICK_MS);

    return () => clearInterval(id);
  }, [autoAdvance, activeQuoteIndex, handleNextQuote]);

  // Hold to pause. A short press is a tap: left edge back, everything else forward.
  const handlePressStart = (e) => {
    if (e.target.closest('button') || e.target.closest('a')) return;
    if (e.type === 'touchstart') {
      touchHandledRef.current = false;
    }
    touchStartTime.current = Date.now();
    setIsPlaying(false);
  };

  const handlePressEnd = (e) => {
    if (e.target.closest('button') || e.target.closest('a')) return;

    if (e.type === 'mouseup' && touchHandledRef.current) {
      touchHandledRef.current = false;
      return;
    }
    if (e.type === 'touchend') {
      touchHandledRef.current = true;
    }

    setIsPlaying(true);

    const holdDuration = Date.now() - touchStartTime.current;
    if (holdDuration >= 300) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x =
      (e.clientX || (e.changedTouches && e.changedTouches[0].clientX)) - rect.left;

    if (x < rect.width * 0.3) {
      handlePrevQuote();
    } else {
      handleNextQuote();
    }
  };

  // Keyboard is a first-class path, not a fallback: the tap zones are
  // invisible, so without this the story is gesture-only.
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      handleNextQuote();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      handlePrevQuote();
    } else if (e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      setIsPlaying((prev) => !prev);
    }
  };

  const getQuoteFontSizeClass = (text) => {
    const len = text ? text.length : 0;
    if (len < 60) return 'quote-display';
    if (len > 150) return 'quote-md';
    return 'quote-lg';
  };

  if (filteredQuotes.length === 0) {
    return (
      <div className="feed" style={{ alignItems: 'stretch' }}>
        <div className="feed__header">
          <span className="wordmark">Tathya</span>
          {favoritesOnly && (
            <button
              type="button"
              className="chip chip--lg"
              onClick={() => setFavoritesOnly(false)}
            >
              Show all
            </button>
          )}
        </div>

        <div className="empty-state">
          <div className="empty-state__badge" aria-hidden="true">
            <Sparkles size={28} strokeWidth={1.5} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <h2 className="quote-lg">{favoritesOnly ? 'No favorites yet' : 'Nothing here yet'}</h2>
            <p className="empty-state__text">
              {favoritesOnly
                ? 'Tap the heart on a quote to keep it here.'
                : 'Add your first quote and it becomes a full-screen card.'}
            </p>
          </div>
          {favoritesOnly ? (
            <button type="button" className="btn" onClick={() => setFavoritesOnly(false)}>
              Browse all quotes
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={onOpenAdd}>
              <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
              Add a quote
            </button>
          )}
        </div>
      </div>
    );
  }

  const activeQuote = filteredQuotes[activeQuoteIndex] || filteredQuotes[0];
  if (!activeQuote) return null;

  const total = filteredQuotes.length;
  const segmentCount = Math.min(total, MAX_SEGMENTS);
  const segmentStart =
    segmentCount === total
      ? 0
      : Math.min(Math.max(activeQuoteIndex - Math.floor(segmentCount / 2), 0), total - segmentCount);

  const isFavorite = !!activeQuote.favorite;

  return (
    <div
      className="feed"
      role="region"
      aria-roledescription="quote story"
      aria-label="Quote feed. Use arrow keys to move, space to pause."
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseDown={handlePressStart}
      onMouseUp={handlePressEnd}
      onTouchStart={handlePressStart}
      onTouchEnd={handlePressEnd}
    >
      {/* Story progress. Segments are buttons, so the story position is
          reachable by pointer, keyboard and screen reader. */}
      <div className="progress">
        {Array.from({ length: segmentCount }, (_, i) => {
          const quoteIndex = segmentStart + i;
          const fill =
            quoteIndex < activeQuoteIndex ? 100 : quoteIndex === activeQuoteIndex ? progress : 0;
          return (
            <button
              key={quoteIndex}
              type="button"
              className="progress__seg"
              aria-label={`Go to quote ${quoteIndex + 1} of ${total}`}
              onClick={(e) => {
                e.stopPropagation();
                setActiveQuoteIndex(quoteIndex);
                setProgress(0);
              }}
            >
              <span className="progress__bar">
                <span
                  className="progress__fill"
                  style={{
                    transform: `scaleX(${fill / 100})`,
                    transition:
                      quoteIndex === activeQuoteIndex
                        ? 'none'
                        : 'transform 200ms var(--ease-out)'
                  }}
                />
              </span>
            </button>
          );
        })}
      </div>

      <div className="feed__header">
        <span className="wordmark">Tathya</span>
        <button
          type="button"
          className="chip chip--lg"
          aria-pressed={favoritesOnly}
          onClick={(e) => {
            e.stopPropagation();
            setFavoritesOnly(!favoritesOnly);
          }}
        >
          <Heart
            size={14}
            aria-hidden="true"
            fill={favoritesOnly ? 'currentColor' : 'none'}
            strokeWidth={2}
          />
          Favorites
        </button>
      </div>

      <main className="feed__stage">
        {/* Keyed so each new card fades in instead of the text popping over
            the previous quote. Opacity only - no travel. */}
        <div key={activeQuote.id} className="quote-swap">
          <span className="quote-mark" aria-hidden="true">
            &ldquo;
          </span>

          <p className={getQuoteFontSizeClass(activeQuote.text)}>{activeQuote.text}</p>

          <footer className="quote-meta" style={{ marginTop: 'var(--space-6)' }}>
            <cite className="attribution">{activeQuote.author || 'Anonymous'}</cite>
            {activeQuote.source && <span className="label-caps">{activeQuote.source}</span>}
          </footer>

          {activeQuote.tags && activeQuote.tags.length > 0 && (
            <ul
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--space-2)',
                marginTop: 'var(--space-5)',
                listStyle: 'none'
              }}
            >
              {activeQuote.tags.map((tag, i) => (
                <li key={i} className="tag">
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>

      <div className="action-rail">
        <button
          type="button"
          className="icon-btn"
          aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          aria-pressed={isFavorite}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(activeQuote.id);
          }}
        >
          <Heart
            size={20}
            aria-hidden="true"
            fill={isFavorite ? 'currentColor' : 'none'}
            strokeWidth={1.8}
          />
        </button>

        <button
          type="button"
          className="icon-btn"
          aria-label="Share this quote"
          onClick={(e) => {
            e.stopPropagation();
            onOpenShare(activeQuote);
          }}
        >
          <Share2 size={20} aria-hidden="true" strokeWidth={1.8} />
        </button>

        <button
          type="button"
          className="icon-btn"
          aria-label="More actions"
          onClick={(e) => {
            e.stopPropagation();
            onOpenMenu(activeQuote);
          }}
        >
          <MoreHorizontal size={20} aria-hidden="true" strokeWidth={1.8} />
        </button>
      </div>

      <button type="button" className="fab" aria-label="Add a quote" onClick={onOpenAdd}>
        <Plus size={26} strokeWidth={2.4} aria-hidden="true" />
      </button>

      {/* Announce the current card to screen readers; the story itself is a
          silent visual rotation. */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Quote ${activeQuoteIndex + 1} of ${total}. ${activeQuote.text} — ${
          activeQuote.author || 'Anonymous'
        }`}
      </p>
    </div>
  );
}
