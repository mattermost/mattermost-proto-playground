import { Fragment, type ReactNode } from 'react';
import styles from './Markdown.module.scss';

/**
 * Just enough Markdown for a text block on a Space dashboard: headings,
 * bold, italic, inline code, links, lists, quotes and code blocks. Builds
 * React elements, never HTML strings, so pasted text can't inject markup.
 */
export function Markdown({ text }: { text: string }) {
  return <div className={styles['markdown']}>{blocks(text)}</div>;
}

function blocks(text: string): ReactNode[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const out: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i += 1;
      continue;
    }
    if (line.startsWith('```')) {
      const code: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i]!.startsWith('```')) {
        code.push(lines[i]!);
        i += 1;
      }
      i += 1;
      out.push(
        <pre key={out.length} className={styles['markdown__pre']}>
          <code>{code.join('\n')}</code>
        </pre>,
      );
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const level = heading[1]!.length;
      const Tag = (['h3', 'h4', 'h5'] as const)[level - 1]!;
      out.push(
        <Tag
          key={out.length}
          className={styles[`markdown__h${level}` as 'markdown__h1']}
        >
          {inline(heading[2]!)}
        </Tag>,
      );
      i += 1;
      continue;
    }
    const bullet = /^\s*[-*]\s+/;
    const numbered = /^\s*\d+[.)]\s+/;
    if (bullet.test(line) || numbered.test(line)) {
      const ordered = numbered.test(line);
      const pattern = ordered ? numbered : bullet;
      const items: string[] = [];
      while (i < lines.length && pattern.test(lines[i]!)) {
        items.push(lines[i]!.replace(pattern, ''));
        i += 1;
      }
      const List = ordered ? 'ol' : 'ul';
      out.push(
        <List key={out.length} className={styles['markdown__list']}>
          {items.map((item, n) => (
            <li key={n}>{inline(item)}</li>
          ))}
        </List>,
      );
      continue;
    }
    if (line.startsWith('>')) {
      const quote: string[] = [];
      while (i < lines.length && lines[i]!.startsWith('>')) {
        quote.push(lines[i]!.replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(
        <blockquote key={out.length} className={styles['markdown__quote']}>
          {inline(quote.join(' '))}
        </blockquote>,
      );
      continue;
    }
    const paragraph: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() &&
      !/^(#{1,3}\s|```|>|\s*[-*]\s|\s*\d+[.)]\s)/.test(lines[i]!)
    ) {
      paragraph.push(lines[i]!);
      i += 1;
    }
    out.push(
      <p key={out.length} className={styles['markdown__p']}>
        {paragraph.map((part, n) => (
          <Fragment key={n}>
            {n > 0 ? <br /> : null}
            {inline(part)}
          </Fragment>
        ))}
      </p>,
    );
  }
  return out;
}

const INLINE =
  /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (!part) return null;
    if (/^(\*\*|__).+(\*\*|__)$/.test(part)) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (/^[*_].+[*_]$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    if (/^`.+`$/.test(part)) {
      return (
        <code key={i} className={styles['markdown__code']}>
          {part.slice(1, -1)}
        </code>
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const href = /^(https?:|mailto:|\/)/.test(link[2]!) ? link[2] : undefined;
      return (
        <a
          key={i}
          className={styles['markdown__link']}
          href={href}
          target="_blank"
          rel="noreferrer"
        >
          {link[1]}
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}
