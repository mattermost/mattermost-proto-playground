import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import CloseIcon from '@mattermost/compass-icons/components/close';
import FileGenericOutlineIcon from '@mattermost/compass-icons/components/file-generic-outline';
import FilePdfOutlineIcon from '@mattermost/compass-icons/components/file-pdf-outline';
import FileWordOutlineIcon from '@mattermost/compass-icons/components/file-word-outline';
import GlobeIcon from '@mattermost/compass-icons/components/globe';
import KeyboardReturnIcon from '@mattermost/compass-icons/components/keyboard-return';
import LockIcon from '@mattermost/compass-icons/components/lock';
import MagnifyIcon from '@mattermost/compass-icons/components/magnify';
import { Button } from '@mattermost/compass-ui/components/button';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { IconButton } from '@mattermost/compass-ui/components/icon-button';
import { MenuGroupHeading } from '@mattermost/compass-ui/components/menu-group-heading';
import {
  MenuItem,
  type MenuItemProps,
} from '@mattermost/compass-ui/components/menu-item';
import { UserAvatar } from '@mattermost/compass-ui/components/user-avatar';
import type {
  ChannelResult,
  FileResult,
  MessageHit,
  PersonResult,
  RecentSearch,
} from '../universalSearchData';
import modalStyles from './UniversalSearchModal.module.scss';

export type SearchOptionMeta = {
  onSelect?: () => void;
  actionHint?: string;
};

function channelGlyph(channel: ChannelResult) {
  if (channel.leadingEmoji) {
    return <span aria-hidden>{channel.leadingEmoji}</span>;
  }
  return (
    <Icon
      glyph={channel.leadingVisual === 'private' ? <LockIcon /> : <GlobeIcon />}
    />
  );
}

function fileGlyph(kind: FileResult['kind']) {
  if (kind === 'pdf') return <Icon glyph={<FilePdfOutlineIcon />} />;
  if (kind === 'word') return <Icon glyph={<FileWordOutlineIcon />} />;
  return <Icon glyph={<FileGenericOutlineIcon />} />;
}

type SearchListContextValue = {
  activeIndex: number;
  generation: number;
  setActiveIndex: (index: number) => void;
  register: () => number;
  registerMeta: (index: number, meta: SearchOptionMeta) => void;
  unregisterMeta: (index: number) => void;
};

const SearchListContext = createContext<SearchListContextValue | null>(null);

function useSearchOption(meta?: SearchOptionMeta) {
  const list = useContext(SearchListContext);
  const slot = useRef<{ generation: number; index: number } | null>(null);
  const generation = list?.generation ?? 0;
  if (list && slot.current?.generation !== generation) {
    slot.current = { generation, index: list.register() };
  }
  const index = slot.current?.index ?? 0;
  const selected = list ? index === list.activeIndex : false;

  useEffect(() => {
    if (!list) return;
    list.registerMeta(index, meta ?? {});
    return () => list.unregisterMeta(index);
  }, [index, list, meta]);

  return { list, index, selected };
}

export function SearchOption({
  onSelect,
  actionHint,
  children,
}: {
  onSelect?: () => void;
  actionHint?: string;
  children: (option: {
    index: number;
    selected: boolean;
    onMouseEnter: () => void;
  }) => ReactNode;
}) {
  const metaRef = useRef<SearchOptionMeta>({ onSelect, actionHint });
  metaRef.current = { onSelect, actionHint };
  const { list, index, selected } = useSearchOption(metaRef.current);
  return children({
    index,
    selected,
    onMouseEnter: () => {
      if (list && list.activeIndex !== index) list.setActiveIndex(index);
    },
  });
}

export function SearchResults({
  activeIndex,
  generation,
  onActiveIndexChange,
  optionsRef,
  children,
}: {
  activeIndex: number;
  generation: number;
  onActiveIndexChange: (index: number) => void;
  optionsRef?: MutableRefObject<Map<number, SearchOptionMeta>>;
  children: ReactNode;
}) {
  const nextIndex = useRef(0);
  nextIndex.current = 0;

  return (
    <SearchListContext.Provider
      value={{
        activeIndex,
        generation,
        setActiveIndex: onActiveIndexChange,
        register: () => {
          const index = nextIndex.current;
          nextIndex.current += 1;
          return index;
        },
        registerMeta: (index, meta) => {
          optionsRef?.current.set(index, meta);
        },
        unregisterMeta: (index) => {
          optionsRef?.current.delete(index);
        },
      }}
    >
      {children}
    </SearchListContext.Provider>
  );
}

export type SearchMenuItemProps = MenuItemProps & {
  actionHint?: string;
  enterBadgeLabel?: string;
  hideEnterBadge?: boolean;
};

export function SearchMenuItem({
  actionHint,
  enterBadgeLabel,
  hideEnterBadge = false,
  onClick,
  ...props
}: SearchMenuItemProps) {
  return (
    <SearchOption
      actionHint={actionHint}
      onSelect={
        onClick
          ? () => onClick({} as React.MouseEvent<HTMLButtonElement>)
          : undefined
      }
    >
      {({ index, selected, onMouseEnter }) => {
        const showBadge =
          selected &&
          !hideEnterBadge &&
          !props.trailingVisual &&
          !props.trailingElement;
        return (
          <MenuItem
            {...props}
            id={`universal-search-option-${index}`}
            role="option"
            tabIndex={-1}
            aria-selected={selected}
            trailingElement={showBadge ? true : props.trailingElement}
            trailingVisual={
              showBadge ? (
                <span
                  className={modalStyles['universal-search-modal__enter-badge']}
                  aria-hidden
                >
                  <Icon glyph={<KeyboardReturnIcon />} size="12" />
                  {enterBadgeLabel ? <span>{enterBadgeLabel}</span> : null}
                </span>
              ) : (
                props.trailingVisual
              )
            }
            className={[
              props.className,
              selected
                ? modalStyles['universal-search-modal__option--highlighted']
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={onClick}
            onMouseEnter={(event) => {
              props.onMouseEnter?.(event);
              onMouseEnter();
            }}
          />
        );
      }}
    </SearchOption>
  );
}

export function ChannelRows({
  channels,
  onSelect,
}: {
  channels: ChannelResult[];
  onSelect?: (channel: ChannelResult) => void;
}) {
  return (
    <>
      {channels.map((channel) => (
        <SearchMenuItem
          key={channel.id}
          label={channel.name}
          leadingVisual={channelGlyph(channel)}
          mentionCount={channel.mentionCount}
          actionHint={`Open #${channel.name}`}
          enterBadgeLabel="Open"
          onClick={onSelect ? () => onSelect(channel) : undefined}
        />
      ))}
    </>
  );
}

export function PersonRows({
  people,
  onSelect,
}: {
  people: PersonResult[];
  onSelect?: (person: PersonResult) => void;
}) {
  return (
    <>
      {people.map((person) => (
        <SearchMenuItem
          key={person.id}
          label={person.name}
          secondaryLabel={person.username}
          secondaryLabelPosition={person.username ? 'inline' : undefined}
          leadingVisual={
            <UserAvatar
              src={person.avatarSrc}
              alt={person.name}
              size="24"
              status={person.status === 'online'}
            />
          }
          actionHint={`Message ${person.name}`}
          enterBadgeLabel="Open"
          onClick={onSelect ? () => onSelect(person) : undefined}
        />
      ))}
    </>
  );
}

export function MessageRows({ messages }: { messages: MessageHit[] }) {
  return (
    <>
      {messages.map((message) => (
        <SearchMenuItem
          key={message.id}
          label={message.username}
          secondaryLabel={`${message.channelName} · ${message.body}`}
          leadingVisual={
            <UserAvatar
              src={message.avatarSrc}
              alt={message.username}
              size="24"
            />
          }
        />
      ))}
    </>
  );
}

export function FileRows({
  files,
  onSelect,
}: {
  files: FileResult[];
  onSelect?: (file: FileResult) => void;
}) {
  return (
    <>
      {files.map((file) => (
        <SearchMenuItem
          key={file.id}
          label={file.name}
          secondaryLabel={file.secondaryLabel}
          secondaryLabelPosition="inline"
          leadingVisual={fileGlyph(file.kind)}
          actionHint={`Open ${file.name}`}
          enterBadgeLabel="Open"
          onClick={onSelect ? () => onSelect(file) : undefined}
        />
      ))}
    </>
  );
}

export function RecentSearchRows({
  searches,
  onSelect,
  onRemove,
}: {
  searches: RecentSearch[];
  onSelect?: (label: string) => void;
  onRemove?: (id: string) => void;
}) {
  return (
    <>
      {searches.map((search) => (
        <div
          key={search.id}
          className={modalStyles['universal-search-modal__removable']}
        >
          <SearchMenuItem
            label={search.label}
            leadingVisual={<Icon glyph={<MagnifyIcon />} />}
            actionHint={`Search "${search.label}"`}
            hideEnterBadge
            onClick={onSelect ? () => onSelect(search.label) : undefined}
          />
          <IconButton
            className={modalStyles['universal-search-modal__remove']}
            size="x-small"
            aria-label={`Remove ${search.label}`}
            icon={<Icon glyph={<CloseIcon />} />}
            onClick={() => onRemove?.(search.id)}
          />
        </div>
      ))}
    </>
  );
}

export function Section({
  label,
  action,
  children,
}: {
  label: string;
  action?: { label: string; onClick: () => void };
  children: ReactNode;
}) {
  return (
    <>
      {action ? (
        <div className={modalStyles['universal-search-modal__section-header']}>
          <MenuGroupHeading label={label} />
          <Button
            emphasis="link"
            size="x-small"
            type="button"
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        </div>
      ) : (
        <MenuGroupHeading label={label} />
      )}
      {children}
    </>
  );
}
