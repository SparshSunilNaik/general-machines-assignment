import type { Citation } from '../../contracts/engine';
import { IconBook, IconChevron, IconExternal } from './icons';
import { ConfidenceBadge } from './ui';

/** One legal source: instrument + clause, confidence, expandable Thai text + English translation, link out. */
export function CitationView({ c }: { c: Citation }) {
  return (
    <details className="cite disclosure">
      <summary>
        <IconBook size={14} style={{ marginTop: 2, color: 'var(--ink-3)', flex: '0 0 auto' }} />
        <span className="cite-main">
          <span className="cite-instr">{c.instrumentEn}</span>
          <span className="cite-clause">
            {' · '}
            <span className="thai">{c.clause}</span>
          </span>
        </span>
        <ConfidenceBadge c={c.confidence} />
        <IconChevron size={12} />
      </summary>
      <div className="cite-body">
        <div className="thai muted" style={{ fontSize: 'var(--fs-micro)' }}>
          {c.instrument}
        </div>
        {c.thai && (
          <blockquote className="quote-th" lang="th">
            {c.thai}
          </blockquote>
        )}
        {c.english && <p className="quote-en">{c.english}</p>}
        {c.url && (
          <a className="linkbtn" href={c.url} target="_blank" rel="noopener noreferrer">
            Open source document <IconExternal size={12} />
          </a>
        )}
      </div>
    </details>
  );
}

export function Citations({ items }: { items: Citation[] }) {
  if (!items.length) return null;
  return (
    <div className="cites">
      {items.map((c, i) => (
        <CitationView key={`${c.instrument}-${c.clause}-${i}`} c={c} />
      ))}
    </div>
  );
}
