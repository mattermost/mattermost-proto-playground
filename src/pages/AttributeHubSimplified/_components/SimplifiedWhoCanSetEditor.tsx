import { useId, useMemo, useRef, useState } from 'react';
import AccountOutlineIcon from '@mattermost/compass-icons/components/account-outline';
import Icon from '@/components/ui/Icon/Icon';
import Chip from '@/components/ui/Chip/Chip';
import FixedPopoverMenu from '@/components/ui/FixedPopoverMenu/FixedPopoverMenu';
import PopoverMenu, {
  PopoverMenuGroup,
  PopoverMenuGroupTitle,
  PopoverMenuScroll,
} from '@/components/ui/PopoverMenu/PopoverMenu';
import MenuItem from '@/components/ui/MenuItem/MenuItem';
import SectionNotice from '@/components/ui/SectionNotice/SectionNotice';
import {
  isPolicyLocked,
  SYNC_WHO_SETS,
  whoCanSetLock,
  type HubAttribute,
  type ResourceConfig,
} from '@/pages/AttributeManagementHub/hubData';
import { refuseRequiredUnfillableSetter } from '@/pages/AttributeManagementHub/_components/AppliesToEditor/ResourceConfigPanel';
import {
  applySettersList,
  selectedSetters,
} from './appliesToModel';
import {
  setterRoleOptions,
  type SetterRoleOption,
} from './setterPickerData';
import comboboxStyles from './WhoCanEdit.module.scss';
import styles from './SimplifiedWhoCanSetEditor.module.scss';

export interface SimplifiedWhoCanSetEditorProps {
  attribute: HubAttribute;
  config: ResourceConfig;
  onChange: (next: Partial<ResourceConfig>) => void;
  /** Panel sets this so setter edits participate in the creator-fillable rule. */
  bindCreatorRule?: boolean;
  ignoreAttributeLocks?: boolean;
  forceLocked?: boolean;
  onUnfillableRefuse?: () => void;
}

const SYNC_SYSTEMS = SYNC_WHO_SETS;

function matchesQuery(value: string, query: string): boolean {
  return value.toLowerCase().includes(query.trim().toLowerCase());
}

export default function SimplifiedWhoCanSetEditor({
  attribute,
  config,
  onChange,
  ignoreAttributeLocks = false,
  forceLocked = false,
  onUnfillableRefuse,
}: SimplifiedWhoCanSetEditorProps) {
  const { resource } = config;
  const wcs = config.whoCanSet;
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const policyLocked = isPolicyLocked(attribute);
  const inheritLock = whoCanSetLock(attribute, resource);
  const syncLocked =
    wcs.relationalDefault != null && SYNC_SYSTEMS.includes(wcs.relationalDefault);
  const membersBlocked = policyLocked && resource !== 'Posts';
  const selected = selectedSetters(config);
  const selectedNames = useMemo(() => new Set(selected), [selected]);

  const rolePool = useMemo(
    () => setterRoleOptions(resource, membersBlocked),
    [resource, membersBlocked],
  );

  const filteredResourceRoles = useMemo(
    () =>
      rolePool.filter(
        (role) =>
          role.group === 'resource' &&
          !selectedNames.has(role.name) &&
          (query.trim() === '' || matchesQuery(role.name, query)),
      ),
    [query, rolePool, selectedNames],
  );

  const filteredSystemRoles = useMemo(
    () =>
      rolePool.filter(
        (role) =>
          role.group === 'system' &&
          !selectedNames.has(role.name) &&
          (query.trim() === '' || matchesQuery(role.name, query)),
      ),
    [query, rolePool, selectedNames],
  );

  const hasResults = filteredResourceRoles.length > 0 || filteredSystemRoles.length > 0;
  const hasSelections = selected.length > 0;

  const commitSetters = (nextSelected: string[]) => {
    const nextWhoCanSet = applySettersList(resource, nextSelected);
    if (
      refuseRequiredUnfillableSetter(
        attribute,
        config,
        { whoCanSet: nextWhoCanSet },
        { ignoreAttributeLocks, forceLocked },
      )
    ) {
      onUnfillableRefuse?.();
      return;
    }
    onChange({ whoCanSet: nextWhoCanSet });
  };

  const addRole = (role: SetterRoleOption) => {
    commitSetters([...selected, role.name]);
    setQuery('');
    inputRef.current?.focus();
    setOpen(true);
  };

  const removeRole = (subject: string) => {
    commitSetters(selected.filter((entry) => entry !== subject));
  };

  const openMenu = () => setOpen(true);

  const placeholder = hasSelections
    ? 'Enter roles to allow…'
    : 'Enter roles to allow setting this value…';

  if (inheritLock.locked && inheritLock.parent) {
    // Singular noun — the parent kind is plural ("Teams"), the possessive is not.
    const parentLabel = inheritLock.parent.replace(/s$/, '').toLowerCase();
    return (
      <SectionNotice
        type="Info"
        title="Locked to inherited value"
        description={`Every ${resource.replace(/s$/, '').toLowerCase()} uses the ${parentLabel}’s value, so there is no setter to choose. Change "Inherit from ${inheritLock.parent.replace(/s$/, '')}" above to allow edits.`}
      />
    );
  }

  if (syncLocked) {
    return (
      <div className={styles['setter__locked']}>
        <Chip size="Medium">{wcs.relationalDefault}</Chip>
        <span className={styles['setter__hint']}>
          Set by the sync system — not editable.
        </span>
      </div>
    );
  }

  const policyCount = `${attribute.usedByPolicies} ${
    attribute.usedByPolicies === 1 ? 'policy' : 'policies'
  }`;
  const noOneCanSet = config.required && selected.length === 0;

  return (
    <div className={comboboxStyles['edit']}>
      <div
        ref={fieldRef}
        className={comboboxStyles['edit__field']}
        onMouseDown={(event) => {
          if (event.target === fieldRef.current) {
            event.preventDefault();
            inputRef.current?.focus();
          }
        }}
      >
        {selected.map((subject) => (
          <Chip
            key={subject}
            size="Medium"
            leadingIcon={<AccountOutlineIcon />}
            onRemove={() => removeRole(subject)}
          >
            {subject}
          </Chip>
        ))}
        <input
          ref={inputRef}
          className={comboboxStyles['edit__input']}
          type="text"
          value={query}
          placeholder={placeholder}
          aria-label="Add roles who can set this value"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listboxId}
          role="combobox"
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={openMenu}
          onClick={openMenu}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setOpen(false);
              inputRef.current?.blur();
              return;
            }
            if (event.key === 'Enter') {
              event.preventDefault();
              const first = filteredResourceRoles[0] ?? filteredSystemRoles[0];
              if (first) {
                addRole(first);
              }
            }
          }}
        />
      </div>

      <FixedPopoverMenu
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={fieldRef}
        className={comboboxStyles['edit__menu']}
        minWidthFloor={600}
      >
        <PopoverMenu className={comboboxStyles['edit__popover']}>
          <PopoverMenuScroll maxHeight={320}>
            <div id={listboxId} role="listbox" aria-label="Roles who can set">
              {filteredResourceRoles.length > 0 && (
                <PopoverMenuGroup aria-label="Resource roles">
                  <PopoverMenuGroupTitle>Resource roles</PopoverMenuGroupTitle>
                  {filteredResourceRoles.map((role) => (
                    <MenuItem
                      key={role.name}
                      label={role.name}
                      secondaryLabel={
                        role.memberCount > 0 ? `${role.memberCount} users` : undefined
                      }
                      secondaryLabelPosition="Inline"
                      leadingVisual={<Icon size="16" glyph={<AccountOutlineIcon />} />}
                      onClick={() => addRole(role)}
                    />
                  ))}
                </PopoverMenuGroup>
              )}
              {filteredSystemRoles.length > 0 && (
                <PopoverMenuGroup aria-label="System roles">
                  <PopoverMenuGroupTitle>System roles</PopoverMenuGroupTitle>
                  {filteredSystemRoles.map((role) => (
                    <MenuItem
                      key={role.name}
                      label={role.name}
                      secondaryLabel={`${role.memberCount} users`}
                      secondaryLabelPosition="Inline"
                      leadingVisual={<Icon size="16" glyph={<AccountOutlineIcon />} />}
                      onClick={() => addRole(role)}
                    />
                  ))}
                </PopoverMenuGroup>
              )}
              {!hasResults && (
                <p className={comboboxStyles['edit__empty']}>
                  {query.trim() === ''
                    ? 'All roles are already added.'
                    : 'No matching roles.'}
                </p>
              )}
            </div>
          </PopoverMenuScroll>
        </PopoverMenu>
      </FixedPopoverMenu>

      {membersBlocked && (
        <p className={styles['setter__hint']}>
          “Members” is unavailable — this attribute is used by {policyCount}, so a
          value any member can set can’t be trusted for access decisions.
        </p>
      )}

      {noOneCanSet && (
        <SectionNotice
          type="Danger"
          title="No one can set this value"
          description={`This resource requires a value, but no setter is selected. Choose who can set it so ${resource.toLowerCase()} can be created.`}
        />
      )}
    </div>
  );
}
