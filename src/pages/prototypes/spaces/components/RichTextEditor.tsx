import {
  useEffect,
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type ReactNode,
} from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import CodeTagsIcon from '@mattermost/compass-icons/components/code-tags';
import FormatBoldIcon from '@mattermost/compass-icons/components/format-bold';
import FormatHeaderIcon from '@mattermost/compass-icons/components/format-header';
import FormatItalicIcon from '@mattermost/compass-icons/components/format-italic';
import FormatListBulletedIcon from '@mattermost/compass-icons/components/format-list-bulleted';
import FormatListNumberedIcon from '@mattermost/compass-icons/components/format-list-numbered';
import FormatQuoteOpenIcon from '@mattermost/compass-icons/components/format-quote-open';
import LinkVariantIcon from '@mattermost/compass-icons/components/link-variant';
import { Markdown } from './Markdown';
import styles from './RichTextEditor.module.scss';

export interface RichTextEditorProps {
  label: string;
  /** Markdown in. */
  value: string;
  /** Markdown out, on every edit. */
  onChange: (markdown: string) => void;
  placeholder?: string;
}

interface Active {
  bold: boolean;
  italic: boolean;
  ul: boolean;
  ol: boolean;
  block: string;
}

const IDLE: Active = {
  bold: false,
  italic: false,
  ul: false,
  ol: false,
  block: 'p',
};

/**
 * A what-you-see-is-what-you-get text editor for dashboard text widgets.
 * It edits formatted text in place and hands back Markdown, so the saved
 * widget renders through the same safe Markdown renderer. Pasted content
 * comes in as plain text.
 */
export function RichTextEditor({
  label,
  value,
  onChange,
  placeholder = 'Write something',
}: RichTextEditorProps) {
  const labelId = useId();
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRange = useRef<Range | null>(null);
  const linkFieldRef = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState<Active>(IDLE);
  const [empty, setEmpty] = useState(!value.trim());
  const [linking, setLinking] = useState(false);
  const [url, setUrl] = useState('');

  // The editor is uncontrolled: fill it once from the Markdown.
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = value.trim()
      ? renderToStaticMarkup(<Markdown text={value} />).replace(
          /^<div[^>]*>|<\/div>$/g,
          '',
        )
      : '<p><br></p>';
    document.execCommand('defaultParagraphSeparator', false, 'p');
    // Only on mount: later edits come from the editor itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Move focus into the link field when it opens.
  useEffect(() => {
    if (linking) linkFieldRef.current?.focus();
  }, [linking]);

  // Reflect the formatting at the caret in the toolbar.
  useEffect(() => {
    const onSelection = () => {
      const el = editorRef.current;
      const node = document.getSelection()?.anchorNode;
      if (!el || !node || !el.contains(node)) return;
      setActive({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
        block: document.queryCommandValue('formatBlock').toLowerCase(),
      });
    };
    document.addEventListener('selectionchange', onSelection);
    return () => document.removeEventListener('selectionchange', onSelection);
  }, []);

  const emit = () => {
    const el = editorRef.current;
    if (!el) return;
    const markdown = toMarkdown(el);
    setEmpty(!markdown.trim());
    onChange(markdown);
  };

  const run = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emit();
    document.dispatchEvent(new Event('selectionchange'));
  };

  const toggleBlock = (tag: 'h3' | 'blockquote') =>
    run('formatBlock', active.block === tag ? 'p' : tag);

  const inlineCode = () => {
    const text = document.getSelection()?.toString() || 'code';
    run('insertHTML', `<code>${escapeHtml(text)}</code>&#8203;`);
  };

  const openLink = () => {
    const selection = document.getSelection();
    savedRange.current =
      selection && selection.rangeCount && editorRef.current
        ? editorRef.current.contains(selection.anchorNode)
          ? selection.getRangeAt(0).cloneRange()
          : null
        : null;
    setUrl('');
    setLinking(true);
  };

  const applyLink = () => {
    const raw = url.trim();
    setLinking(false);
    if (!raw) return;
    const href = /^(https?:|mailto:)/i.test(raw) ? raw : `https://${raw}`;
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const selection = document.getSelection();
    if (savedRange.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRange.current);
    }
    if (!selection || selection.isCollapsed) {
      run('insertHTML', `<a href="${escapeHtml(href)}">${escapeHtml(raw)}</a>`);
    } else {
      run('createLink', href);
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    run('insertText', event.clipboardData.getData('text/plain'));
  };

  const tool = (
    labelText: string,
    glyph: ReactNode,
    onClick: () => void,
    toggled?: boolean,
  ) => (
    <IconButton
      size="x-small"
      icon={<Icon glyph={glyph} />}
      aria-label={labelText}
      title={labelText}
      toggled={toggled}
      // Keep the text selection while clicking a tool.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    />
  );

  return (
    <div className={styles['rich-text']}>
      <span id={labelId} className={styles['rich-text__label']}>
        {label}
      </span>
      <div className={styles['rich-text__frame']}>
        <div
          className={styles['rich-text__toolbar']}
          role="toolbar"
          aria-label="Formatting"
        >
          {tool('Bold', <FormatBoldIcon />, () => run('bold'), active.bold)}
          {tool(
            'Italic',
            <FormatItalicIcon />,
            () => run('italic'),
            active.italic,
          )}
          {tool('Inline code', <CodeTagsIcon />, inlineCode)}
          {tool('Link', <LinkVariantIcon />, openLink)}
          <span className={styles['rich-text__divider']} aria-hidden />
          {tool(
            'Heading',
            <FormatHeaderIcon />,
            () => toggleBlock('h3'),
            active.block === 'h3',
          )}
          {tool(
            'Bulleted list',
            <FormatListBulletedIcon />,
            () => run('insertUnorderedList'),
            active.ul,
          )}
          {tool(
            'Numbered list',
            <FormatListNumberedIcon />,
            () => run('insertOrderedList'),
            active.ol,
          )}
          {tool(
            'Quote',
            <FormatQuoteOpenIcon />,
            () => toggleBlock('blockquote'),
            active.block === 'blockquote',
          )}
        </div>
        {linking ? (
          <form
            className={styles['rich-text__link']}
            onSubmit={(event) => {
              event.preventDefault();
              applyLink();
            }}
          >
            <TextInput
              className={styles['rich-text__link-field']}
              aria-label="Link address"
              placeholder="https://…"
              value={url}
              ref={linkFieldRef}
              onChange={(event) => setUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation();
                  setLinking(false);
                }
              }}
            />
            <Button type="submit" emphasis="tertiary" size="small">
              Add link
            </Button>
            <Button
              emphasis="link"
              size="small"
              onClick={() => setLinking(false)}
            >
              Cancel
            </Button>
          </form>
        ) : null}
        <div
          ref={editorRef}
          className={`${styles['rich-text__editor']} ${
            empty ? styles['rich-text__editor--empty'] : ''
          }`}
          role="textbox"
          aria-multiline
          aria-labelledby={labelId}
          tabIndex={0}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={emit}
          onPaste={onPaste}
        />
      </div>
    </div>
  );
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const HEADING_LEVEL: Record<string, string> = {
  H1: '#',
  H2: '#',
  H3: '#',
  H4: '##',
  H5: '###',
  H6: '###',
};

const BLOCK_TAGS = new Set([
  'P',
  'DIV',
  'UL',
  'OL',
  'BLOCKQUOTE',
  'PRE',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
]);

/** Turns the editor's DOM back into the Markdown the renderer understands. */
function toMarkdown(root: HTMLElement): string {
  const blocks: string[] = [];
  collectBlocks(root, blocks);
  return blocks.join('\n\n');
}

/**
 * Walks block by block. A paragraph that holds a list, quote or heading (the
 * editor can nest them) is walked into instead of flattened.
 */
function collectBlocks(container: HTMLElement, blocks: string[]) {
  let loose = '';
  const flush = () => {
    if (loose.trim()) blocks.push(loose.trim());
    loose = '';
  };
  container.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      loose += clean(node.textContent ?? '');
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    const tag = node.tagName;
    if (!BLOCK_TAGS.has(tag)) {
      loose += tag === 'BR' ? '\n' : inlineMarkdown(node);
      return;
    }
    flush();
    if (
      (tag === 'P' || tag === 'DIV') &&
      Array.from(node.children).some((child) => BLOCK_TAGS.has(child.tagName))
    ) {
      collectBlocks(node, blocks);
      return;
    }
    const text = inlineMarkdown(node).trim();
    if (HEADING_LEVEL[tag]) {
      if (text)
        blocks.push(`${HEADING_LEVEL[tag]} ${text.replace(/\n+/g, ' ')}`);
    } else if (tag === 'UL' || tag === 'OL') {
      const items = Array.from(node.children)
        .map((li, i) => {
          const body = inlineMarkdown(li as HTMLElement)
            .replace(/\n+/g, ' ')
            .trim();
          return body ? `${tag === 'OL' ? `${i + 1}.` : '-'} ${body}` : '';
        })
        .filter(Boolean);
      if (items.length) blocks.push(items.join('\n'));
    } else if (tag === 'BLOCKQUOTE') {
      if (text) {
        blocks.push(
          text
            .split('\n')
            .map((line) => `> ${line}`)
            .join('\n'),
        );
      }
    } else if (tag === 'PRE') {
      blocks.push(`\`\`\`\n${node.textContent ?? ''}\n\`\`\``);
    } else if (text) {
      blocks.push(text);
    }
  });
  flush();
}

function clean(text: string) {
  return text.replace(/\u200b/g, '').replace(/\u00a0/g, ' ');
}

function inlineMarkdown(el: HTMLElement): string {
  let out = '';
  el.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out += clean(node.textContent ?? '');
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    const inner = inlineMarkdown(node);
    switch (node.tagName) {
      case 'BR':
        out += '\n';
        break;
      case 'B':
      case 'STRONG':
        out += inner.trim() ? `**${inner}**` : inner;
        break;
      case 'I':
      case 'EM':
        out += inner.trim() ? `_${inner}_` : inner;
        break;
      case 'CODE':
        out += inner ? `\`${inner}\`` : '';
        break;
      case 'A': {
        const href = node.getAttribute('href') ?? '';
        out += /^(https?:|mailto:)/i.test(href) ? `[${inner}](${href})` : inner;
        break;
      }
      case 'P':
      case 'DIV':
        out += `${inner}\n`;
        break;
      default:
        out += inner;
    }
  });
  return out;
}
