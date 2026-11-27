import React, { useState, useEffect, useRef } from 'react';
import { X, Check, Plus } from 'lucide-react';

const PRESET_THEMES = [
  { name: 'Midnight Cobalt', style: { background: 'linear-gradient(135deg, #10162f 0%, #0b0d1a 100%)' }, ink: '#ffffff' },
  { name: 'Ethereal Dawn', style: { background: 'linear-gradient(135deg, #2b1e42 0%, #0d0c15 100%)' }, ink: '#ffffff' },
  { name: 'Forest Green', style: { background: 'linear-gradient(135deg, #0b2518 0%, #030805 100%)' }, ink: '#ffffff' },
  { name: 'Sunset Orange', style: { background: 'linear-gradient(135deg, #380e14 0%, #0c0204 100%)' }, ink: '#ffffff' },
  { name: 'Sand Solid', style: { background: '#f5f2eb' }, ink: '#1e201e' },
  { name: 'Charcoal Solid', style: { background: '#121412' }, ink: '#ffffff' }
];

const PRESET_TAGS = ['philosophy', 'mindfulness', 'wisdom', 'life', 'science', 'art'];

/** Syne is loaded at 700-800 only, so these stay on real faces. */
const quoteType = (length) => {
  if (length < 60) return { fontSize: 'var(--quote-xl)', fontWeight: 800, lineHeight: 1.14 };
  if (length > 150) return { fontSize: 'var(--quote-md)', fontWeight: 700, lineHeight: 1.42 };
  return { fontSize: 'var(--quote-lg)', fontWeight: 700, lineHeight: 1.24 };
};

export default function AddFlow({ onSave, onCancel }) {
  const [text, setText] = useState('');
  const [author, setAuthor] = useState('');
  const [source, setSource] = useState('');
  const [selectedTheme, setSelectedTheme] = useState(PRESET_THEMES[0]);
  const [tags, setTags] = useState([]);
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const textareaRef = useRef(null);
  const tagInputRef = useRef(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    if (isAddingTag) tagInputRef.current?.focus();
  }, [isAddingTag]);

  const canSave = text.trim().length > 0;

  const handleSave = () => {
    if (!canSave) return;
    onSave({
      text: text.trim(),
      author: author.trim() || 'Anonymous',
      source: source.trim() || '',
      theme: selectedTheme.name,
      tags
    });
  };

  const handleToggleTag = (tag) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleAddCustomTag = (event) => {
    event.preventDefault();
    const cleanTag = newTagInput.trim().toLowerCase();
    if (cleanTag && !tags.includes(cleanTag)) {
      setTags((prev) => [...prev, cleanTag]);
    }
    setNewTagInput('');
    setIsAddingTag(false);
  };

  return (
    <div className="screen">
      <header className="screen__header">
        <button type="button" className="icon-btn icon-btn--plain" onClick={onCancel} aria-label="Cancel">
          <X size={22} aria-hidden="true" />
        </button>
        <span className="label-caps">New quote</span>
        {/* Balances the close button so the title sits optically centred. */}
        <span aria-hidden="true" style={{ width: 44 }} />
      </header>

      <div className="screen__body">
        <div>
          <label className="field__label" htmlFor="quote-text">
            The quote
          </label>
          <textarea
            id="quote-text"
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type your universal truth…"
            style={{
              ...quoteType(text.length),
              width: '100%',
              marginTop: 'var(--space-3)',
              minHeight: 180,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-color)',
              fontFamily: 'var(--font-quote)',
              resize: 'none',
              opacity: text ? 1 : 0.42,
              textWrap: 'pretty'
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="field">
            <label className="field__label" htmlFor="quote-author">
              Author
            </label>
            <input
              id="quote-author"
              type="text"
              className="field__input"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Anonymous"
              autoComplete="off"
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="quote-source">
              Source <span style={{ textTransform: 'none', letterSpacing: 0 }}>— optional</span>
            </label>
            <input
              id="quote-source"
              type="text"
              className="field__input"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Book, speech, podcast…"
              autoComplete="off"
            />
          </div>
        </div>

        <div>
          <p className="field__label" style={{ marginBottom: 'var(--space-2)' }}>
            Tags
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="chip"
                aria-pressed="true"
                aria-label={`Remove tag ${tag}`}
                onClick={() => handleToggleTag(tag)}
              >
                {tag}
                <X size={11} aria-hidden="true" />
              </button>
            ))}

            {isAddingTag ? (
              <form onSubmit={handleAddCustomTag}>
                <input
                  ref={tagInputRef}
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onBlur={() => {
                    if (!newTagInput.trim()) setIsAddingTag(false);
                  }}
                  placeholder="tag name…"
                  aria-label="New tag name"
                  className="field__input"
                  style={{ width: 132, minHeight: 36, padding: '4px 0' }}
                />
              </form>
            ) : (
              <button type="button" className="chip" onClick={() => setIsAddingTag(true)}>
                <Plus size={11} aria-hidden="true" />
                Add tag
              </button>
            )}
          </div>

          <p className="field__label" style={{ marginTop: 'var(--space-4)', marginBottom: 'var(--space-2)' }}>
            Suggestions
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            {PRESET_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="chip"
                aria-pressed={tags.includes(tag)}
                onClick={() => handleToggleTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      <footer className="screen__footer">
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
          <span className="field__label">Card colour</span>
          <span className="label-caps" style={{ color: 'var(--text-color)' }}>
            {selectedTheme.name}
          </span>
        </div>

        <div
          role="group"
          aria-label="Card colour"
          style={{ display: 'flex', gap: 'var(--space-3)', overflowX: 'auto', paddingBottom: 2 }}
        >
          {PRESET_THEMES.map((theme) => {
            const isSelected = selectedTheme.name === theme.name;
            return (
              <button
                key={theme.name}
                type="button"
                onClick={() => setSelectedTheme(theme)}
                aria-pressed={isSelected}
                aria-label={theme.name}
                style={{
                  ...theme.style,
                  width: 44,
                  height: 44,
                  flexShrink: 0,
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: 'var(--rounded-full)',
                  border: isSelected ? '2px solid currentColor' : '2px solid var(--chrome-border)',
                  cursor: 'pointer',
                  color: theme.ink,
                  transition: 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)'
                }}
              >
                {isSelected ? (
                  <Check size={16} strokeWidth={3} aria-hidden="true" />
                ) : (
                  <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.65, fontFamily: 'var(--font-quote)' }}>
                    Aa
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={handleSave}
          disabled={!canSave}
        >
          {canSave ? 'Save quote' : 'Write something first'}
        </button>
      </footer>
    </div>
  );
}
