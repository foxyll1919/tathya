import React, { useState, useEffect } from 'react';
import FeedView from './components/FeedView';
import AddFlow from './components/AddFlow';
import SuccessView from './components/SuccessView';
import ShareSheet from './components/ShareSheet';
import Sheet from './components/Sheet';
import { useTimeTheme } from './hooks/useTimeTheme';
import { Heart, Trash2, Share2, X } from 'lucide-react';

const DEFAULT_QUOTES = [
  {
    id: '1',
    text: "The most beautiful things in the world cannot be seen or touched, they are felt with the heart.",
    author: "Antoine de Saint-Exupéry",
    source: "The Little Prince",
    theme: "Midnight Cobalt",
    tags: ["mindfulness", "wisdom"],
    favorite: false
  },
  {
    id: '2',
    text: "The only constant in life is change.",
    author: "Heraclitus",
    source: "Ancient Greece",
    theme: "Sunset Orange",
    tags: ["wisdom", "philosophy"],
    favorite: true
  },
  {
    id: '3',
    text: "Silence is a source of great strength.",
    author: "Lao Tzu",
    source: "Tao Te Ching",
    theme: "Forest Green",
    tags: ["philosophy"],
    favorite: false
  },
  {
    id: '4',
    text: "The cosmos is within us. We are made of star-stuff. We are a way for the universe to know itself.",
    author: "Carl Sagan",
    source: "Cosmos",
    theme: "Ethereal Dawn",
    tags: ["science", "mindfulness"],
    favorite: false
  }
];

export default function App() {
  const { theme } = useTimeTheme();

  const [quotes, setQuotes] = useState(() => {
    const saved = localStorage.getItem('tathya_wisdom_quotes');
    return saved ? JSON.parse(saved) : DEFAULT_QUOTES;
  });

  const [activeTab, setActiveTab] = useState('feed'); // 'feed' | 'add' | 'success'
  const [activeQuoteIndex, setActiveQuoteIndex] = useState(0);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [savedQuotePreview, setSavedQuotePreview] = useState(null);

  // Overlays
  const [selectedQuoteId, setSelectedQuoteId] = useState(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    localStorage.setItem('tathya_wisdom_quotes', JSON.stringify(quotes));
  }, [quotes]);

  // Read the live record rather than a snapshot, so a favourite toggled from
  // the feed cannot leave a stale menu behind it.
  const selectedQuote = selectedQuoteId
    ? quotes.find((q) => q.id === selectedQuoteId) || null
    : null;

  const handleToggleFavorite = (id) => {
    setQuotes((prev) =>
      prev.map((q) => (q.id === id ? { ...q, favorite: !q.favorite } : q))
    );
  };

  const handleAddQuote = (newQuote) => {
    const quoteObject = {
      id: Date.now().toString(),
      ...newQuote,
      favorite: false
    };

    setQuotes((prev) => [quoteObject, ...prev]);
    setSavedQuotePreview(quoteObject);
    setActiveTab('success');
  };

  const handleDeleteQuote = (id) => {
    setQuotes((prev) => prev.filter((q) => q.id !== id));
    setIsMenuOpen(false);
    setSelectedQuoteId(null);
    setConfirmingDelete(false);

    if (activeQuoteIndex > 0 && activeQuoteIndex >= quotes.length - 1) {
      setActiveQuoteIndex(quotes.length - 2);
    }
  };

  const handleViewInLibrary = () => {
    if (savedQuotePreview) {
      const index = quotes.findIndex((q) => q.id === savedQuotePreview.id);
      if (index !== -1) {
        setFavoritesOnly(false);
        setActiveQuoteIndex(index);
      }
    }
    setActiveTab('feed');
  };

  const handleAddAnother = () => {
    setSavedQuotePreview(null);
    setActiveTab('add');
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
    setSelectedQuoteId(null);
    setConfirmingDelete(false);
  };

  const openMenu = (quote) => {
    setSelectedQuoteId(quote.id);
    setConfirmingDelete(false);
    setIsMenuOpen(true);
  };

  const openShare = (quote) => {
    setSelectedQuoteId(quote.id);
    setIsShareOpen(true);
  };

  const activeQuote = (favoritesOnly ? quotes.filter((q) => q.favorite) : quotes)[activeQuoteIndex];
  const themeClass =
    activeQuote && activeTab === 'feed'
      ? `theme-${activeQuote.theme.toLowerCase().replace(/\s+/g, '-')}`
      : 'theme-charcoal-solid';

  return (
    <div className={`app-container ${themeClass}`} data-theme={theme}>
      {activeTab === 'feed' && (
        <FeedView
          quotes={quotes}
          activeQuoteIndex={activeQuoteIndex}
          setActiveQuoteIndex={setActiveQuoteIndex}
          favoritesOnly={favoritesOnly}
          setFavoritesOnly={setFavoritesOnly}
          onOpenMenu={openMenu}
          onToggleFavorite={handleToggleFavorite}
          onOpenShare={openShare}
          onOpenAdd={() => setActiveTab('add')}
        />
      )}

      {activeTab === 'add' && (
        <AddFlow onSave={handleAddQuote} onCancel={() => setActiveTab('feed')} />
      )}

      {activeTab === 'success' && (
        <SuccessView
          quote={savedQuotePreview}
          onViewLibrary={handleViewInLibrary}
          onAddAnother={handleAddAnother}
        />
      )}

      {/* Mounted while a quote is selected so the sheet can play its exit
          animation; `open` drives visibility. */}
      {selectedQuote && (
        <ShareSheet quote={selectedQuote} open={isShareOpen} onClose={() => setIsShareOpen(false)} />
      )}

      <Sheet open={isMenuOpen && !!selectedQuote} onClose={closeMenu} label="Quote options">
        {selectedQuote && !confirmingDelete && (
          <>
            <div className="sheet__title">
              <span className="label-caps">Quote options</span>
              <button
                type="button"
                className="icon-btn icon-btn--plain"
                onClick={closeMenu}
                aria-label="Close"
                style={{ width: 36, height: 36 }}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="sheet__preview">
              <span className="label-caps">Selected quote</span>
              <p className="sheet__quote">&ldquo;{selectedQuote.text}&rdquo;</p>
            </div>

            <button
              type="button"
              className="sheet__row"
              aria-pressed={!!selectedQuote.favorite}
              onClick={() => handleToggleFavorite(selectedQuote.id)}
            >
              <Heart
                size={18}
                aria-hidden="true"
                fill={selectedQuote.favorite ? 'currentColor' : 'none'}
              />
              {selectedQuote.favorite ? 'Remove from favorites' : 'Add to favorites'}
            </button>

            <button
              type="button"
              className="sheet__row"
              onClick={() => {
                setIsMenuOpen(false);
                setIsShareOpen(true);
              }}
            >
              <Share2 size={18} aria-hidden="true" />
              Share and customise
            </button>

            <button
              type="button"
              className="sheet__row sheet__row--danger"
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2 size={18} aria-hidden="true" />
              Delete quote
            </button>
          </>
        )}

        {selectedQuote && confirmingDelete && (
          <>
            <div className="sheet__title">
              <span className="label-caps">Delete quote</span>
            </div>
            <p className="sheet__note">
              This removes the quote from your library for good. There is no undo.
            </p>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <button
                type="button"
                className="btn btn--block"
                onClick={() => setConfirmingDelete(false)}
              >
                Keep it
              </button>
              <button
                type="button"
                className="btn btn--danger btn--block"
                onClick={() => handleDeleteQuote(selectedQuote.id)}
              >
                Delete
              </button>
            </div>
          </>
        )}
      </Sheet>
    </div>
  );
}
