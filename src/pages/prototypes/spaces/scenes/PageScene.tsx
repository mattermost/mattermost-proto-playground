import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import {
  PopoverMenu,
  PopoverMenuDivider,
} from '@mattermost/compass-ui/components/popover-menu';
import { Scrollbar } from '@mattermost/compass-ui/components/scrollbar';
import { Tag, type TagType } from '@mattermost/compass-ui/components/tag';
import { UserAvatarGroup } from '@mattermost/compass-ui/components/user-avatar-group';
import ArrowCollapseIcon from '@mattermost/compass-icons/components/arrow-collapse';
import ArrowExpandIcon from '@mattermost/compass-icons/components/arrow-expand';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import ChevronRightIcon from '@mattermost/compass-icons/components/chevron-right';
import CodeTagsIcon from '@mattermost/compass-icons/components/code-tags';
import ContentCopyIcon from '@mattermost/compass-icons/components/content-copy';
import DotsHorizontalIcon from '@mattermost/compass-icons/components/dots-horizontal';
import FileTextOutlineIcon from '@mattermost/compass-icons/components/file-text-outline';
import FormatBoldIcon from '@mattermost/compass-icons/components/format-bold';
import FormatHeader2Icon from '@mattermost/compass-icons/components/format-header-2';
import FormatItalicIcon from '@mattermost/compass-icons/components/format-italic';
import FormatListBulletedIcon from '@mattermost/compass-icons/components/format-list-bulleted';
import FormatListNumberedIcon from '@mattermost/compass-icons/components/format-list-numbered';
import FormatQuoteOpenIcon from '@mattermost/compass-icons/components/format-quote-open';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import HomeVariantOutlineIcon from '@mattermost/compass-icons/components/home-variant-outline';
import InformationOutlineIcon from '@mattermost/compass-icons/components/information-outline';
import LinkVariantIcon from '@mattermost/compass-icons/components/link-variant';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import MessageTextOutlineIcon from '@mattermost/compass-icons/components/message-text-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import RestoreIcon from '@mattermost/compass-icons/components/restore';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import { SpaceItemHeader } from '../components/SpaceItemHeader';
import { PEOPLE } from '../spacesData';
import type { DocBlock, SpaceDoc } from '../spaceDocs';
import styles from './PageScene.module.scss';

export interface PageSceneProps {
  title: string;
  doc: SpaceDoc;
  /** Last edit, as the Space lists it: "14 Nov". */
  updated: string;
  spaceName: string;
  onOpenSpace: () => void;
}

const STATUSES: { label: SpaceDoc['status']; type: TagType }[] = [
  { label: 'Draft', type: 'default' },
  { label: 'In review', type: 'warning' },
  { label: 'Approved', type: 'success' },
];

const TOOLS: { label: string; glyph: ReactNode }[] = [
  { label: 'Bold', glyph: <FormatBoldIcon /> },
  { label: 'Italic', glyph: <FormatItalicIcon /> },
  { label: 'Heading', glyph: <FormatHeader2Icon /> },
  { label: 'Bulleted list', glyph: <FormatListBulletedIcon /> },
  { label: 'Numbered list', glyph: <FormatListNumberedIcon /> },
  { label: 'Quote', glyph: <FormatQuoteOpenIcon /> },
  { label: 'Code', glyph: <CodeTagsIcon /> },
  { label: 'Link', glyph: <LinkVariantIcon /> },
];

function Block({ block }: { block: DocBlock }) {
  switch (block.type) {
    case 'h2':
      return <h2>{block.text}</h2>;
    case 'h3':
      return <h3>{block.text}</h3>;
    case 'quote':
      return <blockquote>{block.text}</blockquote>;
    case 'ul':
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      );
    default:
      return <p>{block.text}</p>;
  }
}

function MenuAnchor({
  trigger,
  children,
}: {
  trigger: (open: boolean, toggle: () => void) => ReactNode;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useOutsideClose(ref, open, close);
  return (
    <div className={styles['page-scene__menu-anchor']} ref={ref}>
      {trigger(open, () => setOpen((value) => !value))}
      <div className={styles['page-scene__menu']}>
        <PopoverMenu open={open} role="menu">
          {children(close)}
        </PopoverMenu>
      </div>
    </div>
  );
}

/**
 * A page in a Space, laid out as the Conflux page view is: one bar with the
 * formatting tools at the left and the page's state and actions at the right,
 * a centred document column with the page's place, icon and title, and a
 * minimap of its headings on the right edge.
 */
export default function PageScene({
  title: initialTitle,
  doc,
  updated,
  spaceName,
  onOpenSpace,
}: PageSceneProps) {
  const [title, setTitle] = useState(initialTitle);
  const [status, setStatus] = useState(doc.status);
  const [wide, setWide] = useState(false);
  const statusTag = STATUSES.find((item) => item.label === status)!;
  const headings = doc.blocks.filter((block) => block.type === 'h2');
  const words = doc.blocks
    .flatMap((block) => ('items' in block ? block.items : [block.text]))
    .join(' ')
    .split(/\s+/).length;

  return (
    <div className={styles['page-scene']}>
      <SpaceItemHeader
        glyph={<FileTextOutlineIcon />}
        title={title || 'Untitled'}
        spaceName={spaceName}
        onOpenSpace={onOpenSpace}
        actions={
          <div className={styles['page-scene__right']}>
            <span className={styles['page-scene__updated']}>
              Updated {updated}
            </span>
            <UserAvatarGroup
              size="24"
              max={3}
              avatars={doc.authorIds
                .filter((id) => PEOPLE[id])
                .map((id) => ({
                  key: id,
                  src: PEOPLE[id]!.avatar,
                  name: PEOPLE[id]!.name,
                }))}
            />
            <MenuAnchor
              trigger={(open, toggle) => (
                <button
                  type="button"
                  aria-label={`Status: ${status}`}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  onClick={toggle}
                  style={{
                    all: 'unset',
                    cursor: 'pointer',
                  }}
                >
                  <Tag
                    label={
                      <>
                        {status}
                        <Icon glyph={<ChevronDownIcon />} size="12" />
                      </>
                    }
                    type={statusTag.type}
                    size="small"
                  />
                </button>
              )}
            >
              {(close) =>
                STATUSES.map((item) => (
                  <MenuItem
                    key={item.label}
                    role="menuitem"
                    label={item.label}
                    onClick={() => {
                      setStatus(item.label);
                      close();
                    }}
                  />
                ))
              }
            </MenuAnchor>
            <div className={styles['page-scene__actions']}>
              <IconButton
                size="small"
                icon={<Icon glyph={<MagnifyIcon />} />}
                aria-label="Find in this Space"
              />
              <IconButton
                size="small"
                icon={<Icon glyph={<PlusIcon />} />}
                aria-label="New page"
              />
              <IconButton
                size="small"
                icon={<Icon glyph={<MessageTextOutlineIcon />} />}
                aria-label="Comments"
              />
              <IconButton
                size="small"
                icon={<Icon glyph={<GlobeIcon />} />}
                aria-label="Open to the Space · Restrict access"
              />
              <MenuAnchor
                trigger={(open, toggle) => (
                  <IconButton
                    size="small"
                    icon={<Icon glyph={<DotsHorizontalIcon />} />}
                    aria-label="More actions"
                    aria-haspopup="menu"
                    aria-expanded={open}
                    toggled={open}
                    onClick={toggle}
                  />
                )}
              >
                {(close) => (
                  <>
                    {[
                      ['Page details', <InformationOutlineIcon key="i" />],
                      ['Version history', <RestoreIcon key="r" />],
                      ['New subpage', <PlusIcon key="p" />],
                      ['Duplicate', <ContentCopyIcon key="c" />],
                      ['Copy link', <LinkVariantIcon key="l" />],
                    ].map(([label, glyph]) => (
                      <MenuItem
                        key={label as string}
                        role="menuitem"
                        label={label as string}
                        leadingVisual={<Icon glyph={glyph as ReactNode} />}
                        onClick={close}
                      />
                    ))}
                    <PopoverMenuDivider />
                    <MenuItem
                      role="menuitem"
                      label="Save as template…"
                      leadingVisual={<Icon glyph={<FileTextOutlineIcon />} />}
                      onClick={close}
                    />
                  </>
                )}
              </MenuAnchor>
              <IconButton
                size="small"
                icon={
                  <Icon
                    glyph={wide ? <ArrowCollapseIcon /> : <ArrowExpandIcon />}
                  />
                }
                aria-label={wide ? 'Standard width' : 'Wide width'}
                toggled={wide}
                onClick={() => setWide((on) => !on)}
              />
            </div>
          </div>
        }
      />
      <div className={styles['page-scene__bar']}>
        <div
          className={styles['page-scene__tools']}
          role="toolbar"
          aria-label="Formatting"
        >
          {TOOLS.map((tool) => (
            <IconButton
              key={tool.label}
              size="small"
              icon={<Icon glyph={tool.glyph} />}
              aria-label={tool.label}
            />
          ))}
        </div>
      </div>

      <Scrollbar className={styles['page-scene__scroll']}>
        <div
          className={`${styles['page-scene__column']} ${
            wide ? styles['page-scene__column--wide'] : ''
          }`}
        >
          <nav className={styles['page-scene__crumbs']} aria-label="Breadcrumb">
            <IconButton
              size="small"
              icon={<Icon glyph={<HomeVariantOutlineIcon />} />}
              aria-label="Space home"
              onClick={onOpenSpace}
            />
            <Icon glyph={<ChevronRightIcon />} size="12" />
            <span>{title || 'Untitled'}</span>
          </nav>
          <div className={styles['page-scene__heading']}>
            <span className={styles['page-scene__icon']} aria-hidden>
              {doc.icon}
            </span>
            <input
              className={styles['page-scene__title']}
              value={title}
              placeholder="Untitled"
              aria-label="Page title"
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className={styles['page-scene__content']}>
            {doc.blocks.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </div>
          <div className={styles['page-scene__count']}>{words} words</div>
          <section
            className={styles['page-scene__backlinks']}
            aria-label="Linked from"
          >
            <h2 className={styles['page-scene__backlinks-title']}>
              <Icon glyph={<LinkVariantIcon />} size="16" />
              Linked from {doc.linkedFrom.length} pages
            </h2>
            <ul className={styles['page-scene__backlinks-list']}>
              {doc.linkedFrom.map((name) => (
                <li key={name}>
                  <Button
                    emphasis="link"
                    size="small"
                    leadingIcon={<Icon glyph={<FileTextOutlineIcon />} />}
                  >
                    {name}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </Scrollbar>

      <div className={styles['page-scene__outline']} aria-hidden>
        {headings.map((_, i) => (
          <span
            key={i}
            className={`${styles['page-scene__dash']} ${
              i === 0 ? styles['page-scene__dash--active'] : ''
            }`}
            style={{ width: 16 }}
          />
        ))}
      </div>
    </div>
  );
}
