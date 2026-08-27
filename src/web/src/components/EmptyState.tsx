import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  body?: string;
  ctaLabel?: string;
  onCtaClick?: () => void;
  icon?: ReactNode;
}

function DefaultIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 13V6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 13l2.6 5.2a2 2 0 0 0 1.8 1.1h7.2a2 2 0 0 0 1.8-1.1L20 13"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 13h4.5a1 1 0 0 1 .95.68l.6 1.64a1 1 0 0 0 .95.68h1.6a1 1 0 0 0 .95-.68l.6-1.64a1 1 0 0 1 .95-.68H20"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EmptyState({ title, body, ctaLabel, onCtaClick, icon }: EmptyStateProps) {
  return (
    <div className="empty-state-panel">
      <div className="empty-state-icon">{icon ?? <DefaultIcon />}</div>
      <p className="empty-state-title">{title}</p>
      {body && <p className="empty-state-body">{body}</p>}
      {ctaLabel && onCtaClick && (
        <button type="button" className="btn btn-secondary" onClick={onCtaClick}>
          {ctaLabel}
        </button>
      )}
    </div>
  );
}
