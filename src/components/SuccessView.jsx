import React from 'react';
import { Check } from 'lucide-react';

export default function SuccessView({ quote, onViewLibrary, onAddAnother }) {
  if (!quote) return null;

  const themeClass = `theme-${quote.theme.toLowerCase().replace(/\s+/g, '-')}`;

  const typeFor = (text) => {
    const len = text ? text.length : 0;
    if (len < 60) return { fontSize: 'clamp(18px, 5.4vw, 25px)', lineHeight: 1.16 };
    if (len > 150) return { fontSize: 'clamp(13px, 3.6vw, 16px)', lineHeight: 1.4 };
    return { fontSize: 'clamp(15px, 4.4vw, 20px)', lineHeight: 1.28 };
  };

  return (
    <div className="screen">
      <div
        className="screen__body"
        style={{ alignItems: 'center', justifyContent: 'center', gap: 'var(--space-6)' }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-3)' }}>
          <div
            aria-hidden="true"
            className="animate-success"
            style={{
              width: 64,
              height: 64,
              display: 'grid',
              placeItems: 'center',
              borderRadius: 'var(--rounded-full)',
              background: 'var(--text-color)',
              color: 'var(--surface-solid)',
              boxShadow: 'var(--shadow-2)'
            }}
          >
            <Check size={30} strokeWidth={2.6} />
          </div>
          <h2 className="label-caps" role="status" style={{ fontSize: 'var(--text-xs)' }}>
            Saved to your library
          </h2>
        </div>

        <article
          className={`preview-card ${themeClass}`}
          aria-label={`Preview of ${quote.author || 'Anonymous'}`}
          style={{
            width: '100%',
            maxWidth: 320,
            aspectRatio: '3 / 4',
            padding: 'var(--space-6)'
          }}
        >
          <span className="quote-mark" aria-hidden="true" style={{ fontSize: 64 }}>
            &ldquo;
          </span>

          <p
            style={{
              ...typeFor(quote.text),
              fontFamily: 'var(--font-quote)',
              fontWeight: 700,
              letterSpacing: '-0.01em',
              marginBottom: 'var(--space-4)',
              display: '-webkit-box',
              WebkitLineClamp: 9,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}
          >
            {quote.text}
          </p>

          <div className="quote-meta">
            <cite className="attribution" style={{ fontSize: 10 }}>
              {quote.author || 'Anonymous'}
            </cite>
            {quote.source && (
              <span className="label-caps" style={{ fontSize: 9, opacity: 0.75 }}>
                {quote.source}
              </span>
            )}
          </div>
        </article>
      </div>

      <footer className="screen__footer">
        <button type="button" className="btn btn--primary btn--block" onClick={onViewLibrary}>
          View in library
        </button>
        <button type="button" className="btn btn--block" onClick={onAddAnother}>
          Add another
        </button>
      </footer>
    </div>
  );
}
