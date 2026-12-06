import React from 'react';

/**
 * Architectural line-art illustrations using currentColor + CSS tokens
 * so Light and Dark modes stay crisp with zero cartoon artifacts.
 */
export function EmptyStateIllustration({ variant = 'search', width = 148, height = 104 }) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 160 112"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={{ color: 'var(--primary-text)' }}
    >
      <rect x="8" y="8" width="144" height="96" rx="4" fill="var(--bg-soft)" stroke="var(--border-color)" strokeWidth="1.2" />
      {variant === 'favorites' && (
        <>
          <rect x="34" y="28" width="92" height="58" rx="3" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.4" />
          <path d="M46 72L68 54l16 14 14-12 16 16" stroke="var(--border-strong)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d="M80 51s-9.5-6-11.6-12c-1.5-4.3 1.7-7.8 5.8-7.8 2.4 0 4.4 1.3 5.8 3.2 1.4-1.9 3.4-3.2 5.8-3.2 4.1 0 7.3 3.5 5.8 7.8C89.5 45 80 51 80 51z"
            fill="var(--bg-soft)"
            stroke="var(--accent-color)"
            strokeWidth="1.5"
          />
        </>
      )}
      {variant === 'visits' && (
        <>
          <rect x="36" y="26" width="88" height="62" rx="3" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.4" />
          <line x1="36" y1="43" x2="124" y2="43" stroke="currentColor" strokeWidth="1.3" />
          <line x1="58" y1="20" x2="58" y2="31" stroke="var(--accent-color)" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="102" y1="20" x2="102" y2="31" stroke="var(--accent-color)" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="52" y="54" width="16" height="12" rx="1.5" stroke="var(--border-strong)" strokeWidth="1.2" />
          <rect x="74" y="54" width="16" height="12" rx="1.5" stroke="var(--accent-color)" strokeWidth="1.3" />
          <rect x="96" y="54" width="16" height="12" rx="1.5" stroke="var(--border-strong)" strokeWidth="1.2" />
        </>
      )}
      {variant === 'dashboard' && (
        <>
          <line x1="26" y1="84" x2="134" y2="84" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M42 84V44l38-18 38 18v40" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="69" y="58" width="22" height="26" stroke="var(--accent-color)" strokeWidth="1.5" />
          <circle cx="80" cy="43" r="5.5" stroke="currentColor" strokeWidth="1.3" />
        </>
      )}
      {variant === 'notFound' && (
        <>
          <line x1="28" y1="84" x2="132" y2="84" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M46 84V46l34-18 16 8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M108 54v30" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="3 3" strokeLinecap="round" />
          <circle cx="104" cy="40" r="10" fill="var(--bg-surface)" stroke="var(--accent-color)" strokeWidth="1.5" />
          <line x1="100.5" y1="36.5" x2="107.5" y2="43.5" stroke="var(--accent-color)" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="107.5" y1="36.5" x2="100.5" y2="43.5" stroke="var(--accent-color)" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {variant === 'search' && (
        <>
          <circle cx="74" cy="52" r="21" fill="var(--bg-surface)" stroke="currentColor" strokeWidth="1.5" />
          <line x1="89" y1="67" x2="105" y2="83" stroke="var(--accent-color)" strokeWidth="2" strokeLinecap="round" />
          <path d="M64 56v-7l10-6 10 6v7H64z" stroke="var(--border-strong)" strokeWidth="1.3" />
        </>
      )}
    </svg>
  );
}

export function AuthArchitectureIllustration() {
  return (
    <svg
      width="100%"
      viewBox="0 0 360 220"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1" y="1" width="358" height="218" rx="6" stroke="rgba(237, 232, 222, 0.22)" strokeWidth="1.2" />
      <line x1="28" y1="184" x2="332" y2="184" stroke="rgba(237, 232, 222, 0.55)" strokeWidth="1.5" />
      {/* Left modernist volume */}
      <rect x="54" y="76" width="124" height="108" stroke="rgba(237, 232, 222, 0.85)" strokeWidth="1.5" />
      <rect x="74" y="100" width="34" height="50" stroke="rgba(212, 149, 111, 0.9)" strokeWidth="1.4" />
      <rect x="122" y="100" width="34" height="84" stroke="rgba(237, 232, 222, 0.65)" strokeWidth="1.4" />
      {/* Arched colonnade */}
      <path d="M178 184V92C178 65 200 44 227 44C254 44 276 65 276 92V184" stroke="rgba(237, 232, 222, 0.85)" strokeWidth="1.5" />
      <path d="M196 184V112C196 95 210 81 227 81C244 81 258 95 258 112V184" stroke="rgba(212, 149, 111, 0.85)" strokeWidth="1.4" />
      {/* Courtyard accent block */}
      <rect x="276" y="122" width="44" height="62" stroke="rgba(237, 232, 222, 0.5)" strokeWidth="1.3" />
      <circle cx="227" cy="63" r="4" fill="#D4956F" />
    </svg>
  );
}
