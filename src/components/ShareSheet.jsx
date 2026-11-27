import React, { useState, useCallback } from 'react';
import { X, Copy, Download, Share2, Check, Loader2, AlertCircle } from 'lucide-react';
import { downloadCardPng, getCardFile } from '../utils/cardExport';
import { useShare } from '../hooks/useShare';
import Sheet from './Sheet';

const ASPECT_RATIOS = [
  { label: '9:16 Story', value: '9/16', style: { aspectRatio: '9 / 16', width: 180, height: 320 } },
  { label: '1:1 Square', value: '1/1', style: { aspectRatio: '1 / 1', width: 220, height: 220 } },
  { label: '16:9 Post', value: '16/9', style: { aspectRatio: '16 / 9', width: 300, height: 169 } },
];

const CAPTION = (q) =>
  `"${q.text}"\n\n— ${q.author}${q.source ? ` (${q.source})` : ''}\n\nShared via Tathya`;

const FILENAME = (q, ratio) =>
  `tathya_${(q.author || 'quote').toLowerCase().replace(/\s+/g, '_')}_${ratio.value.replace('/', 'x')}.png`;

export default function ShareSheet({ quote, onClose, open = true }) {
  const [selectedRatio, setSelectedRatio] = useState(ASPECT_RATIOS[0]);
  const [copied, setCopied] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [highRes, setHighRes] = useState(false);
  const { shareQuote, copied: shareCopied } = useShare();

  const LONG_EDGE = highRes ? 2160 : 1080;

  const handleCopyText = useCallback(async () => {
    if (busy || !quote) return;
    setBusy('copy');
    setError(null);
    try {
      await navigator.clipboard.writeText(CAPTION(quote));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy failed:', err);
      setError('Could not copy text — your browser blocked the clipboard.');
    } finally {
      setBusy(null);
    }
  }, [busy, quote]);

  const handleSave = useCallback(async () => {
    if (busy || !quote) return;
    setBusy('save');
    setError(null);
    try {
      await downloadCardPng(quote, FILENAME(quote, selectedRatio), {
        ratio: selectedRatio.value,
        width: LONG_EDGE,
      });
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2000);
    } catch (err) {
      console.error('Save failed:', err);
      setError('Could not generate the image. Please try again.');
    } finally {
      setBusy(null);
    }
  }, [busy, quote, selectedRatio, LONG_EDGE]);

  const handleShare = useCallback(async () => {
    if (busy || !quote) return;
    setBusy('share');
    setError(null);
    try {
      const file = await getCardFile(quote, FILENAME(quote, selectedRatio), {
        ratio: selectedRatio.value,
        width: LONG_EDGE,
      });
      const result = await shareQuote({
        title: `Tathya — ${quote.author || 'Quote'}`,
        text: CAPTION(quote),
        file,
      });
      if (result?.status === 'copied') {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      console.error('Share failed:', err);
      setError('Could not share. Try Save instead.');
    } finally {
      setBusy(null);
    }
  }, [busy, quote, selectedRatio, shareQuote, LONG_EDGE]);

  if (!quote) return null;

  const themeClass = `theme-${quote.theme.toLowerCase().replace(/\s+/g, '-')}`;
  const truncated = quote.text.length > (selectedRatio.value === '9/16' ? 160 : 100);
  const displayText = truncated
    ? `${quote.text.substring(0, selectedRatio.value === '9/16' ? 160 : 100)}…`
    : quote.text;
  const quoteFontSize =
    selectedRatio.value === '16/9' ? 11 : selectedRatio.value === '9/16' ? 13 : 14;

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  return (
    <Sheet open={open} onClose={onClose} dismissible={!busy} label="Export and share">
      <div className="sheet__title">
        <span className="label-caps">Export preview</span>
        <button
          type="button"
          className="icon-btn icon-btn--plain"
          onClick={onClose}
          disabled={!!busy}
          aria-label="Close"
          style={{ width: 36, height: 36 }}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="preview-frame" style={{ minHeight: 340 }}>
        <div
          key={selectedRatio.value}
          className={`preview-card preview-card--swap ${themeClass}`}
          style={{
            ...selectedRatio.style,
            maxWidth: '100%',
            padding: 20,
            flexShrink: 0,
          }}
        >
          <span className="quote-mark" aria-hidden="true" style={{ fontSize: 40 }}>
            &ldquo;
          </span>
          <p
            style={{
              fontFamily: 'var(--font-quote)',
              fontSize: quoteFontSize,
              fontWeight: 700,
              lineHeight: 1.34,
              marginBottom: 'var(--space-3)',
              overflowWrap: 'break-word',
            }}
          >
            {displayText}
          </p>
          <cite className="attribution" style={{ fontSize: 9, fontStyle: 'normal' }}>
            {quote.author || 'Anonymous'}
          </cite>
        </div>
      </div>

      <div className="segmented" role="group" aria-label="Aspect ratio">
        {ASPECT_RATIOS.map((ratio) => (
          <button
            key={ratio.value}
            type="button"
            onClick={() => setSelectedRatio(ratio)}
            disabled={!!busy}
            aria-pressed={selectedRatio.value === ratio.value}
            className="segmented__btn"
          >
            {ratio.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setHighRes((v) => !v)}
        disabled={!!busy}
        aria-pressed={highRes}
        className="sheet__row"
        style={{ justifyContent: 'space-between' }}
      >
        <span className="label-caps" style={{ color: 'var(--subtext-color)' }}>
          Quality
        </span>
        <span className="label-caps" style={{ color: 'var(--text-color)' }}>
          {highRes ? '2K · 2160px' : 'HD · 1080px'}
        </span>
      </button>

      {error && (
        <div role="alert" className="inline-error">
          <AlertCircle size={15} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <div style={{ display: 'flex', gap: 'var(--space-2)', width: '100%' }}>
        <ActionButton
          onClick={handleCopyText}
          disabled={!!busy}
          busy={busy === 'copy'}
          tone="ghost"
          label={copied || shareCopied ? 'Copied' : 'Copy text'}
          icon={copied || shareCopied ? <Check size={15} /> : <Copy size={15} />}
        />
        <ActionButton
          onClick={handleSave}
          disabled={!!busy}
          busy={busy === 'save'}
          tone="surface"
          label={busy === 'save' ? 'Saving…' : savedFlash ? 'Saved' : 'Save'}
          icon={
            busy === 'save' ? (
              <Loader2 size={15} style={{ animation: 'spin 0.9s linear infinite' }} />
            ) : savedFlash ? (
              <Check size={15} />
            ) : (
              <Download size={15} />
            )
          }
        />
        <ActionButton
          onClick={handleShare}
          disabled={!!busy}
          busy={busy === 'share'}
          tone="primary"
          label={busy === 'share' ? 'Sharing…' : 'Share'}
          icon={
            busy === 'share' ? (
              <Loader2 size={15} style={{ animation: 'spin 0.9s linear infinite' }} />
            ) : (
              <Share2 size={15} />
            )
          }
        />
      </div>

      {!canShareFiles && (
        <p className="sheet__note" style={{ textAlign: 'center', fontSize: 'var(--text-xs)' }}>
          Native sharing is unavailable in this browser — use Save.
        </p>
      )}
    </Sheet>
  );
}

function ActionButton({ onClick, disabled, busy, tone, label, icon }) {
  const tones = {
    ghost: {
      background: 'transparent',
      borderColor: 'var(--chrome-border)',
      color: 'var(--subtext-color)',
    },
    surface: {
      background: 'var(--chrome-bg-strong)',
      borderColor: 'var(--chrome-border)',
      color: 'var(--text-color)',
    },
    primary: {
      background: 'var(--text-color)',
      borderColor: 'transparent',
      color: 'var(--on-strong)',
    },
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={busy || undefined}
      className="btn"
      style={{
        ...tones[tone],
        flex: 1,
        minWidth: 0,
        flexDirection: 'column',
        gap: 6,
        minHeight: 64,
        padding: '10px 6px',
        letterSpacing: '0.09em',
        opacity: disabled && !busy ? 0.5 : 1,
      }}
    >
      <span aria-hidden="true" style={{ display: 'inline-flex' }}>
        {icon}
      </span>
      <span>{label}</span>
    </button>
  );
}
