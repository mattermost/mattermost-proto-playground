import { Fragment, type ReactNode } from 'react';
import styles from './PostMessageBody.module.scss';

/**
 * Renders a post's message the way the channel does: paragraphs, bullet lists,
 * > quotes, fenced code blocks, **bold**, *italic*, `code` and [links](url). Every surface that shows a post
 * (center channel, thread, Post attributes modal) uses this, so the message
 * never appears as raw markdown in one place and formatted in another.
 */
export interface PostMessageBodyProps {
  body: string;
  className?: string;
  /** Walkthrough anchor (`?focus=`), no visible effect otherwise. */
  tourFocus?: string;
  /** Inline content placed at the start of the first line (e.g. a portion mark). */
  lead?: ReactNode;
}

const INLINE_PATTERN =
  /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*]+\*|_[^_]+_)/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(INLINE_PATTERN).filter((part) => part !== '');
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={key} className={styles['post-body__code']}>
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      return (
        <a
          key={key}
          className={styles['post-body__link']}
          href={link[2]}
          onClick={(event) => event.preventDefault()}
        >
          {link[1]}
        </a>
      );
    }
    if (
      (part.startsWith('*') && part.endsWith('*')) ||
      (part.startsWith('_') && part.endsWith('_'))
    ) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

const LIST_LINE = /^\s*[-*] /;
const QUOTE_LINE = /^> ?/;
const FENCE_LINE = /^```/;

type Segment = { kind: 'text'; text: string } | { kind: 'code'; text: string };

/** Pulls fenced code blocks out first so their content is never parsed. */
function toSegments(body: string): Segment[] {
  const segments: Segment[] = [];
  let buffer: string[] = [];
  let inCode = false;
  const flush = (kind: Segment['kind']) => {
    if (buffer.length > 0 || kind === 'code') {
      segments.push({ kind, text: buffer.join('\n') });
    }
    buffer = [];
  };
  for (const line of body.split('\n')) {
    if (FENCE_LINE.test(line)) {
      flush(inCode ? 'code' : 'text');
      inCode = !inCode;
      continue;
    }
    buffer.push(line);
  }
  flush(inCode ? 'code' : 'text');
  return segments.filter(
    (segment) => segment.kind === 'code' || segment.text.trim() !== '',
  );
}

/** Splits on blank lines, then separates runs of list lines from text lines. */
function toBlocks(body: string): string[] {
  const blocks: string[] = [];
  for (const chunk of body.split(/\n{2,}/)) {
    let current: string[] = [];
    let currentIsList: string | null = null;
    for (const line of chunk.split('\n').filter((l) => l.trim() !== '')) {
      const isList = LIST_LINE.test(line)
        ? 'list'
        : QUOTE_LINE.test(line)
          ? 'quote'
          : 'text';
      if (currentIsList !== null && isList !== currentIsList) {
        blocks.push(current.join('\n'));
        current = [];
      }
      current.push(line);
      currentIsList = isList;
    }
    if (current.length > 0) blocks.push(current.join('\n'));
  }
  return blocks;
}

export default function PostMessageBody({
  body,
  className,
  tourFocus,
  lead,
}: PostMessageBodyProps) {
  const segments = toSegments(body);
  const leadInFirstText = lead != null && segments[0]?.kind === 'text';
  const withLead = (key: string, content: ReactNode) =>
    leadInFirstText && key === '0-0' ? (
      <>
        <span className={styles['post-body__lead']}>{lead}</span>
        {content}
      </>
    ) : (
      content
    );
  const renderText = (text: string, segmentIndex: number) =>
    toBlocks(text).map((block, blockIndex) => {
      const key = `${segmentIndex}-${blockIndex}`;
      const lines = block.split('\n');
      // A lead can hold block content (chips), which a <p> can't contain.
      const Paragraph = leadInFirstText && key === '0-0' ? 'div' : 'p';
      if (lines.every((line) => LIST_LINE.test(line))) {
        return (
          <ul key={key} className={styles['post-body__list']}>
            {lines.map((line, lineIndex) => (
              <li key={lineIndex}>
                {withLead(
                  lineIndex === 0 ? key : '',
                  renderInline(
                    line.replace(/^\s*[-*] /, ''),
                    `${key}-${lineIndex}`,
                  ),
                )}
              </li>
            ))}
          </ul>
        );
      }
      if (lines.every((line) => QUOTE_LINE.test(line))) {
        return (
          <Fragment key={key}>
            {leadInFirstText && key === '0-0' && (
              <div className={styles['post-body__paragraph']}>
                <span className={styles['post-body__lead']}>{lead}</span>
              </div>
            )}
            <blockquote className={styles['post-body__quote']}>
              {lines.map((line, lineIndex) => (
                <span key={lineIndex}>
                  {lineIndex > 0 && <br />}
                  {renderInline(
                    line.replace(QUOTE_LINE, ''),
                    `${key}-${lineIndex}`,
                  )}
                </span>
              ))}
            </blockquote>
          </Fragment>
        );
      }
      return (
        <Paragraph key={key} className={styles['post-body__paragraph']}>
          {withLead(key, null)}
          {lines.map((line, lineIndex) => (
            <span key={lineIndex}>
              {lineIndex > 0 && <br />}
              {renderInline(line, `${key}-${lineIndex}`)}
            </span>
          ))}
        </Paragraph>
      );
    });

  return (
    <div
      className={[styles['post-body'], className].filter(Boolean).join(' ')}
      data-tour-focus={tourFocus}
    >
      {lead != null && !leadInFirstText && (
        <div className={styles['post-body__paragraph']}>
          <span className={styles['post-body__lead']}>{lead}</span>
        </div>
      )}
      {segments.map((segment, segmentIndex) =>
        segment.kind === 'code' ? (
          <pre key={segmentIndex} className={styles['post-body__code-block']}>
            <code>{segment.text}</code>
          </pre>
        ) : (
          renderText(segment.text, segmentIndex)
        ),
      )}
    </div>
  );
}
