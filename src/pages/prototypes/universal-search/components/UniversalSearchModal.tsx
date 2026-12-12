import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import CreationOutlineIcon from '@mattermost/compass-icons/components/creation-outline';
import { Chip } from '@mattermost/compass-ui/components/chip';
import { Dropdown } from '@mattermost/compass-ui/components/dropdown';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { MenuItem } from '@mattermost/compass-ui/components/menu-item';
import { Modal, ModalOverlay } from '@mattermost/compass-ui/components/modal';
import { PopoverMenu } from '@mattermost/compass-ui/components/popover-menu';
import { SearchInput } from '@mattermost/compass-ui/components/search-input';
import { SegmentedControl } from '@mattermost/compass-ui/components/segmented-control';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import type { SearchTeam } from '../universalSearchData';
import type { SearchTab } from '../universalSearchScenes';
import { SearchResults, type SearchOptionMeta } from './SearchListRows';
import SearchTipBar, { type SearchTip } from './SearchTipBar';
import styles from './UniversalSearchModal.module.scss';

const TABS: { key: SearchTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'channels', label: 'Channels' },
  { key: 'messages', label: 'Messages' },
  { key: 'files', label: 'Files' },
  { key: 'people', label: 'People' },
  { key: 'copilot', label: 'Agents' },
];

export type SearchChip = {
  id: string;
  label: string;
};

type UniversalSearchModalProps = {
  open: boolean;
  container: HTMLElement | null;
  overlayClassName?: string;
  activeTab: SearchTab;
  query: string;
  placeholder: string;
  chips?: SearchChip[];
  tip: SearchTip;
  teams: readonly SearchTeam[];
  selectedTeamId: string;
  onTeamChange: (id: string) => void;
  defaultActiveIndex?: number;
  modifierPickerOpen?: boolean;
  agentsMenuOpen?: boolean;
  children: ReactNode;
  onClose: () => void;
  onTabChange: (tab: SearchTab) => void;
  onQueryChange: (value: string) => void;
  onClearQuery?: () => void;
  onChipRemove?: (id: string) => void;
  onSubmitQuery?: () => void;
  onActiveHintChange?: (hint: string | undefined) => void;
};

export default function UniversalSearchModal({
  open,
  container,
  overlayClassName,
  activeTab,
  query,
  placeholder,
  chips = [],
  tip,
  teams,
  selectedTeamId,
  onTeamChange,
  defaultActiveIndex = 0,
  modifierPickerOpen = false,
  agentsMenuOpen = false,
  children,
  onClose,
  onTabChange,
  onQueryChange,
  onClearQuery,
  onChipRemove,
  onSubmitQuery,
  onActiveHintChange,
}: UniversalSearchModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const teamPickerRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<Map<number, SearchOptionMeta>>(new Map());
  const listSignature = useRef<string | null>(null);
  const previousTab = useRef(activeTab);
  const wasOpen = useRef(open);
  const enterFrom = useRef<'forward' | 'back' | null>(null);
  const [activeIndex, setActiveIndex] = useState(defaultActiveIndex);
  const [listGeneration, setListGeneration] = useState(0);
  const [optionCount, setOptionCount] = useState(0);
  const [teamMenuOpen, setTeamMenuOpen] = useState(false);

  useOutsideClose(teamPickerRef, teamMenuOpen, () => setTeamMenuOpen(false));

  const selectedTeam =
    teams.find((team) => team.id === selectedTeamId) ?? teams[0];

  const moveActive = (delta: number) => {
    const count =
      listRef.current?.querySelectorAll('[role="option"]').length ?? 0;
    if (count === 0) return;
    setActiveIndex((current) => (current + delta + count) % count);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(1);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(-1);
      return;
    }
    if (event.key === 'Tab' && !modifierPickerOpen) {
      event.preventDefault();
      const currentIndex = TABS.findIndex((tab) => tab.key === activeTab);
      const delta = event.shiftKey ? -1 : 1;
      const nextIndex = (currentIndex + delta + TABS.length) % TABS.length;
      onTabChange(TABS[nextIndex].key);
      return;
    }
    if (event.ctrlKey && !event.metaKey && !event.altKey) {
      const digit = Number(event.key);
      if (digit >= 1 && digit <= TABS.length) {
        event.preventDefault();
        onTabChange(TABS[digit - 1].key);
        return;
      }
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const activeOption = optionsRef.current.get(activeIndex);
      if (activeOption?.onSelect) {
        activeOption.onSelect();
      } else {
        onSubmitQuery?.();
      }
    }
  };

  const handleListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    moveActive(event.key === 'ArrowDown' ? 1 : -1);
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open, activeTab]);

  const chipsKey = chips.map((chip) => `${chip.id}:${chip.label}`).join('|');

  useLayoutEffect(() => {
    const options = listRef.current?.querySelectorAll('[role="option"]');
    const count = options?.length ?? 0;
    const signature = `${open}|${activeTab}|${query}|${chipsKey}|${defaultActiveIndex}|${count}`;
    const clampedDefault =
      count > 0 ? Math.min(defaultActiveIndex, count - 1) : 0;
    setOptionCount(count);
    if (listSignature.current === null) {
      listSignature.current = signature;
      setActiveIndex(clampedDefault);
      return;
    }
    if (listSignature.current === signature) return;
    listSignature.current = signature;
    setActiveIndex(clampedDefault);
    setListGeneration((current) => current + 1);
  }, [activeTab, chipsKey, defaultActiveIndex, open, query, children]);

  useEffect(() => {
    const option =
      listRef.current?.querySelectorAll<HTMLElement>('[role="option"]')[
        activeIndex
      ];
    option?.scrollIntoView({ block: 'nearest' });
    onActiveHintChange?.(optionsRef.current.get(activeIndex)?.actionHint);
  }, [activeIndex, listGeneration, onActiveHintChange]);

  if (previousTab.current !== activeTab) {
    const delta =
      TABS.findIndex((tab) => tab.key === activeTab) -
      TABS.findIndex((tab) => tab.key === previousTab.current);
    enterFrom.current =
      open && wasOpen.current && delta !== 0
        ? delta > 0
          ? 'forward'
          : 'back'
        : null;
    previousTab.current = activeTab;
  }
  wasOpen.current = open;

  const activeOptionId =
    optionCount > 0 ? `universal-search-option-${activeIndex}` : undefined;

  return (
    <ModalOverlay
      open={open}
      container={container}
      lockScroll={false}
      className={overlayClassName}
      onClose={onClose}
    >
      <Modal
        open={open}
        className={styles['universal-search-modal']}
        size="medium"
        title="Search"
        bodyPadding="menu"
        headerDivider={false}
        onClose={onClose}
        initialFocusRef={inputRef}
        headerLeading={
          <SegmentedControl
            aria-label="Search modes"
            options={TABS.map((tab) => ({
              ...tab,
              icon:
                tab.key === 'copilot' ? (
                  <Icon glyph={<CreationOutlineIcon />} size="12" />
                ) : undefined,
            }))}
            value={activeTab}
            onChange={(key) => onTabChange(key as SearchTab)}
          />
        }
        headerAction={
          <div
            className={styles['universal-search-modal__team-picker']}
            ref={teamPickerRef}
          >
            <Dropdown
              size="small"
              isOpen={teamMenuOpen}
              aria-expanded={teamMenuOpen}
              aria-haspopup="menu"
              onClick={() => setTeamMenuOpen((current) => !current)}
            >
              {selectedTeam?.label ?? 'All teams'}
            </Dropdown>
            {teamMenuOpen ? (
              <PopoverMenu
                className={styles['universal-search-modal__team-menu']}
                role="menu"
                aria-label="Select team scope"
              >
                {teams.map((team) => (
                  <MenuItem
                    key={team.id}
                    label={team.label}
                    leadingElement={false}
                    trailingElement={team.id === selectedTeam?.id}
                    onClick={() => {
                      onTeamChange(team.id);
                      setTeamMenuOpen(false);
                    }}
                  />
                ))}
              </PopoverMenu>
            ) : null}
          </div>
        }
        headerSlot={
          <div className={styles['universal-search-modal__header']}>
            <div className={styles['universal-search-modal__search-row']}>
              {chips.length > 0 && (
                <div className={styles['universal-search-modal__chips']}>
                  {chips.map((chip) => (
                    <Chip
                      key={chip.id}
                      size="small"
                      onRemove={
                        onChipRemove ? () => onChipRemove(chip.id) : undefined
                      }
                    >
                      {chip.label}
                    </Chip>
                  ))}
                </div>
              )}
              <div className={styles['universal-search-modal__field']}>
                <SearchInput
                  ref={inputRef}
                  size="large"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={optionCount > 0}
                  aria-controls="universal-search-results"
                  aria-activedescendant={activeOptionId}
                  value={query}
                  placeholder={placeholder}
                  aria-label={placeholder}
                  onChange={(event) => onQueryChange(event.target.value)}
                  onClear={onClearQuery}
                  onKeyDown={handleInputKeyDown}
                />
              </div>
            </div>
          </div>
        }
        footerLeading={<SearchTipBar tip={tip} />}
        footerType="pagination"
        footerDivider
      >
        <SearchResults
          activeIndex={activeIndex}
          generation={listGeneration}
          onActiveIndexChange={setActiveIndex}
          optionsRef={optionsRef}
        >
          <div
            className={[
              styles['universal-search-modal__stage'],
              activeTab === 'copilot' && agentsMenuOpen
                ? styles['universal-search-modal__stage--agents']
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div
              key={activeTab}
              ref={listRef}
              id="universal-search-results"
              className={[
                styles['universal-search-modal__list'],
                enterFrom.current === 'forward'
                  ? styles['universal-search-modal__list--enter-forward']
                  : '',
                enterFrom.current === 'back'
                  ? styles['universal-search-modal__list--enter-back']
                  : '',
              ]
                .filter(Boolean)
                .join(' ')}
              role="listbox"
              tabIndex={-1}
              aria-label="Search results"
              onKeyDown={handleListKeyDown}
            >
              {children}
            </div>
          </div>
        </SearchResults>
      </Modal>
    </ModalOverlay>
  );
}
