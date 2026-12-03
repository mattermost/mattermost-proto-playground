import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import CheckIcon from '@mattermost/compass-icons/components/check';
import ChevronDownIcon from '@mattermost/compass-icons/components/chevron-down';
import DragVerticalIcon from '@mattermost/compass-icons/components/drag-vertical';
import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import TrashCanOutlineIcon from '@mattermost/compass-icons/components/trash-can-outline';
import Button from '@/components/ui/Button/Button';
import Icon from '@/components/ui/Icon/Icon';
import IconButton from '@/components/ui/IconButton/IconButton';
import MenuItem from '@/components/ui/MenuItem/MenuItem';
import PopoverMenu, {
  PopoverMenuGroup,
  PopoverMenuGroupTitle,
} from '@/components/ui/PopoverMenu/PopoverMenu';
import SearchInput from '@/components/ui/SearchInput/SearchInput';
import TextInput from '@/components/ui/TextInput/TextInput';
import { useOutsideClose } from '@/hooks/useOutsideClose';
import {
  ATTRIBUTES,
  ATTR_VALUES,
  AVAILABLE_PERMISSIONS,
  ROLE_OPTIONS,
  type Condition,
  type PermissionDef,
  type PolicyRole,
  type TeamPermissionPolicy,
} from '../teamPermissionPoliciesData';
import styles from '../TeamPermissionPolicies.module.scss';

let conditionSeq = 10;

export type PolicyEditorProps = {
  policy: TeamPermissionPolicy;
  onChange: (next: TeamPermissionPolicy) => void;
  onDelete?: () => void;
};

export default function PolicyEditor({
  policy,
  onChange,
  onDelete,
}: PolicyEditorProps) {
  const [roleOpen, setRoleOpen] = useState(false);
  const [attrPickerFor, setAttrPickerFor] = useState<string | null>(null);
  const [addAttrOpen, setAddAttrOpen] = useState(false);
  const [valuePickerFor, setValuePickerFor] = useState<string | null>(null);
  const [attrSearch, setAttrSearch] = useState('');
  const [permOpen, setPermOpen] = useState(false);

  const roleRef = useRef<HTMLDivElement>(null);
  const permRef = useRef<HTMLDivElement>(null);
  const attrMenuRef = useRef<HTMLDivElement>(null);
  const addAttrRef = useRef<HTMLDivElement>(null);
  const valueMenuRef = useRef<HTMLDivElement>(null);

  useOutsideClose(roleRef, roleOpen, () => setRoleOpen(false));
  useOutsideClose(permRef, permOpen, () => setPermOpen(false));
  useOutsideClose(attrMenuRef, attrPickerFor !== null, () => {
    setAttrPickerFor(null);
    setAttrSearch('');
  });
  useOutsideClose(addAttrRef, addAttrOpen, () => {
    setAddAttrOpen(false);
    setAttrSearch('');
  });
  useOutsideClose(valueMenuRef, valuePickerFor !== null, () =>
    setValuePickerFor(null),
  );

  const selectedRole = ROLE_OPTIONS.find((option) => option.id === policy.role)!;
  const subjectLabel = policy.role === 'bots' ? 'bot' : 'user';

  const visibleAttrs = useMemo(() => {
    const audience = policy.role === 'bots' ? 'bot' : 'user';
    return ATTRIBUTES.filter(
      (attr) => attr.audience === 'both' || attr.audience === audience,
    );
  }, [policy.role]);

  const filteredAttrs = useMemo(() => {
    const q = attrSearch.trim().toLowerCase();
    const used = new Set(policy.conditions.map((row) => row.attributeId));
    const base = addAttrOpen
      ? visibleAttrs.filter((attr) => !used.has(attr.id))
      : visibleAttrs;
    if (!q) return base;
    return base.filter(
      (attr) =>
        attr.label.toLowerCase().includes(q) ||
        attr.key.toLowerCase().includes(q),
    );
  }, [visibleAttrs, attrSearch, addAttrOpen, policy.conditions]);

  const permissions = AVAILABLE_PERMISSIONS.filter((perm) =>
    policy.permissionIds.includes(perm.id),
  );
  const unusedPermissions = AVAILABLE_PERMISSIONS.filter(
    (perm) => !policy.permissionIds.includes(perm.id),
  );

  const patch = (partial: Partial<TeamPermissionPolicy>) =>
    onChange({ ...policy, ...partial });

  const closeAttrMenus = () => {
    setAttrPickerFor(null);
    setAddAttrOpen(false);
    setAttrSearch('');
  };

  const setConditionAttr = (conditionId: string, attributeId: string) => {
    const firstValue = ATTR_VALUES[attributeId]?.[0] ?? '';
    patch({
      conditions: policy.conditions.map((row) =>
        row.id === conditionId
          ? { ...row, attributeId, value: firstValue }
          : row,
      ),
    });
    closeAttrMenus();
    setValuePickerFor(null);
  };

  const setConditionValue = (conditionId: string, value: string) => {
    patch({
      conditions: policy.conditions.map((row) =>
        row.id === conditionId ? { ...row, value } : row,
      ),
    });
    setValuePickerFor(null);
  };

  const removeCondition = (conditionId: string) => {
    patch({
      conditions: policy.conditions.filter((row) => row.id !== conditionId),
    });
  };

  const addAttributeById = (attributeId: string) => {
    conditionSeq += 1;
    const next: Condition = {
      id: `c${conditionSeq}`,
      attributeId,
      value: '',
    };
    patch({ conditions: [...policy.conditions, next] });
    closeAttrMenus();
  };

  const switchRole = (next: PolicyRole) => {
    setRoleOpen(false);
    const audience = next === 'bots' ? 'bot' : 'user';
    const first = ATTRIBUTES.find(
      (attr) => attr.audience === 'both' || attr.audience === audience,
    );
    const attributeId = first?.id ?? 'email';
    patch({
      role: next,
      conditions: [
        {
          id: 'c1',
          attributeId,
          value: ATTR_VALUES[attributeId]?.[0] ?? '',
        },
      ],
    });
    closeAttrMenus();
    setValuePickerFor(null);
  };

  const addPermission = (perm: PermissionDef) => {
    patch({ permissionIds: [...policy.permissionIds, perm.id] });
    setPermOpen(false);
  };

  const removePermission = (permId: string) => {
    patch({
      permissionIds: policy.permissionIds.filter((id) => id !== permId),
    });
  };

  const renderAttrMenu = ({
    selectedAttributeId,
    onSelect,
  }: {
    selectedAttributeId?: string;
    onSelect: (attributeId: string) => void;
  }) => {
    const builtIn = filteredAttrs.filter((item) => item.section === 'built-in');
    const custom = filteredAttrs.filter((item) => item.section === 'custom');

    return (
      <div className={styles['ppe__attr-menu']}>
        <PopoverMenu
          aria-label="Select attribute"
          className={styles['ppe__attr-popover']}
        >
          <div className={styles['ppe__attr-search']}>
            <SearchInput
              size="Small"
              placeholder="Search attributes…"
              aria-label="Search attributes"
              value={attrSearch}
              autoFocus
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                setAttrSearch(e.currentTarget.value)
              }
              onClear={() => setAttrSearch('')}
            />
          </div>
          <div className={styles['ppe__attr-body']}>
            {builtIn.length > 0 && (
              <PopoverMenuGroup aria-label="Built-in attributes">
                <PopoverMenuGroupTitle>
                  Built-in attributes
                </PopoverMenuGroupTitle>
                {builtIn.map((item) => (
                  <MenuItem
                    key={item.id}
                    label={item.label}
                    secondaryLabel={item.key}
                    secondaryLabelPosition="Below"
                    leadingElement={false}
                    active={item.id === selectedAttributeId}
                    trailingElement={item.id === selectedAttributeId}
                    onClick={() => onSelect(item.id)}
                  />
                ))}
              </PopoverMenuGroup>
            )}
            {custom.length > 0 && (
              <PopoverMenuGroup aria-label="Custom attributes">
                <PopoverMenuGroupTitle>
                  Custom attributes
                </PopoverMenuGroupTitle>
                {custom.map((item) => (
                  <MenuItem
                    key={item.id}
                    label={item.label}
                    secondaryLabel={item.key}
                    secondaryLabelPosition="Below"
                    leadingElement={false}
                    active={item.id === selectedAttributeId}
                    trailingElement={item.id === selectedAttributeId}
                    onClick={() => onSelect(item.id)}
                  />
                ))}
              </PopoverMenuGroup>
            )}
            {filteredAttrs.length === 0 && (
              <p className={styles['ppe__attr-empty']}>No attributes match</p>
            )}
          </div>
        </PopoverMenu>
      </div>
    );
  };

  return (
    <div className={styles.ppe}>
      <div className={styles['ppe__name-row']}>
        <TextInput
          label="Policy name"
          value={policy.name}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            patch({ name: e.currentTarget.value })
          }
        />
        <p className={styles['ppe__name-help']}>
          Give your policy a name that will be used to identify it in the
          policies list.
        </p>
      </div>

      <div className={styles['ppe__divider']} role="separator" />

      <section className={styles['ppe__section']}>
        <div className={styles['ppe__section-copy']}>
          <h3 className={styles['ppe__section-title']}>
            Who this policy applies to
          </h3>
          <p className={styles['ppe__section-lead']}>
            Define rules based on {subjectLabel} attributes and values
          </p>
        </div>
        <label className={styles['ppe__field-label']}>
          Select a role from the predefined list of team roles
        </label>
        <div className={styles['ppe__role']} ref={roleRef}>
          <button
            type="button"
            className={styles['ppe__role-trigger']}
            aria-expanded={roleOpen}
            aria-haspopup="listbox"
            onClick={() => setRoleOpen((open) => !open)}
          >
            <span>{selectedRole.label}</span>
            <Icon size="16" glyph={<ChevronDownIcon />} />
          </button>
          {roleOpen && (
            <div className={styles['ppe__role-menu']}>
              <PopoverMenu aria-label="Select a role">
                {ROLE_OPTIONS.map((option) => (
                  <MenuItem
                    key={option.id}
                    label={option.label}
                    secondaryLabel={option.description}
                    secondaryLabelPosition="Below"
                    leadingElement={false}
                    active={option.id === policy.role}
                    trailingElement={option.id === policy.role}
                    onClick={() => switchRole(option.id)}
                  />
                ))}
              </PopoverMenu>
            </div>
          )}
        </div>
      </section>

      <div className={styles['ppe__divider']} role="separator" />

      <section className={styles['ppe__section']}>
        <div className={styles['ppe__section-copy']}>
          <h3 className={styles['ppe__section-title']}>
            {policy.role === 'bots'
              ? 'Bot attribute requirements'
              : 'User attribute requirements'}
          </h3>
          <p className={styles['ppe__section-lead']}>
            Select attributes and values that {subjectLabel}s must have for this
            policy
          </p>
        </div>

        <div className={styles['ppe__table']}>
          <div className={styles['ppe__table-head']}>
            <span />
            <span>Attribute</span>
            <span>Operator</span>
            <span>Values</span>
            <span />
          </div>
          {policy.conditions.length === 0 ? (
            <p className={styles['ppe__blank']}>
              Select a {subjectLabel} attribute and values to create a rule
            </p>
          ) : (
            policy.conditions.map((condition) => {
              const attr =
                visibleAttrs.find(
                  (item) => item.id === condition.attributeId,
                ) ?? visibleAttrs[0];
              return (
                <div key={condition.id} className={styles['ppe__table-row']}>
                  <span className={styles['ppe__drag']} aria-hidden>
                    <Icon size="16" glyph={<DragVerticalIcon />} />
                  </span>
                  <div
                    className={styles['ppe__attr-cell']}
                    ref={
                      attrPickerFor === condition.id ? attrMenuRef : undefined
                    }
                  >
                    <button
                      type="button"
                      className={styles['ppe__field-btn']}
                      aria-expanded={attrPickerFor === condition.id}
                      aria-haspopup="listbox"
                      onClick={() => {
                        setValuePickerFor(null);
                        setAddAttrOpen(false);
                        setAttrPickerFor((current) =>
                          current === condition.id ? null : condition.id,
                        );
                        setAttrSearch('');
                      }}
                    >
                      <span>{attr?.label ?? 'Select attribute'}</span>
                    </button>
                    {attrPickerFor === condition.id &&
                      renderAttrMenu({
                        selectedAttributeId: condition.attributeId,
                        onSelect: (attributeId) =>
                          setConditionAttr(condition.id, attributeId),
                      })}
                  </div>
                  <span className={styles['ppe__operator']}>= is</span>
                  <div
                    className={styles['ppe__value-cell']}
                    ref={
                      valuePickerFor === condition.id
                        ? valueMenuRef
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      className={[
                        styles['ppe__field-btn'],
                        !condition.value
                          ? styles['ppe__field-btn--placeholder']
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onClick={() => {
                        setAttrPickerFor(null);
                        setAddAttrOpen(false);
                        setValuePickerFor((current) =>
                          current === condition.id ? null : condition.id,
                        );
                      }}
                    >
                      {condition.value || 'Add value...'}
                    </button>
                    {valuePickerFor === condition.id && (
                      <ul className={styles['ppe__value-menu']} role="listbox">
                        {(ATTR_VALUES[attr?.id ?? ''] ?? []).map((value) => (
                          <li key={value}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={value === condition.value}
                              className={styles['ppe__value-item']}
                              onClick={() =>
                                setConditionValue(condition.id, value)
                              }
                            >
                              {value}
                              {value === condition.value && (
                                <Icon size="16" glyph={<CheckIcon />} />
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <IconButton
                    size="Small"
                    className={styles['ppe__remove']}
                    aria-label="Remove attribute"
                    icon={<Icon size="16" glyph={<TrashCanOutlineIcon />} />}
                    onClick={() => removeCondition(condition.id)}
                  />
                </div>
              );
            })
          )}
          <div className={styles['ppe__add-row']} ref={addAttrRef}>
            <Button
              emphasis="Secondary"
              size="Small"
              leadingIcon={<Icon size="16" glyph={<PlusIcon />} />}
              disabled={
                visibleAttrs.filter(
                  (attr) =>
                    !policy.conditions.some(
                      (row) => row.attributeId === attr.id,
                    ),
                ).length === 0
              }
              aria-expanded={addAttrOpen}
              aria-haspopup="listbox"
              onClick={() => {
                setAttrPickerFor(null);
                setValuePickerFor(null);
                setAttrSearch('');
                setAddAttrOpen((open) => !open);
              }}
            >
              Add attribute
            </Button>
            {addAttrOpen &&
              renderAttrMenu({
                onSelect: addAttributeById,
              })}
          </div>
        </div>

        <div className={styles['ppe__editor-footer']}>
          <p className={styles['ppe__help']}>
            Each row is a single condition that must be met for a {subjectLabel}{' '}
            to comply with the policy. All rules are combined with logical AND
            operator <code className={styles['ppe__and']}>&&</code>.
          </p>
          <Button
            className={styles['ppe__test-btn']}
            emphasis="Tertiary"
            size="Small"
            leadingIcon={<Icon size="16" glyph={<LockOutlineIcon />} />}
            disabled={
              policy.conditions.length === 0 ||
              !policy.conditions.some((c) => c.value)
            }
          >
            Test access rule
          </Button>
        </div>
      </section>

      <div className={styles['ppe__divider']} role="separator" />

      <section className={styles['ppe__section']}>
        <div className={styles['ppe__section-copy']}>
          <h3 className={styles['ppe__section-title']}>
            What permissions are modified
          </h3>
          <p className={styles['ppe__section-lead']}>
            These permissions override the default schemes when policy
            conditions are met
          </p>
        </div>

        <div className={styles['ppe__table']}>
          <div className={styles['ppe__perm-head']}>Permission</div>
          {permissions.length === 0 ? (
            <p className={styles['ppe__blank']}>
              Add a permission to get started…
            </p>
          ) : (
            <ul className={styles['ppe__perm-list']}>
              {permissions.map((perm) => (
                <li key={perm.id} className={styles['ppe__perm-row']}>
                  <span className={styles['ppe__perm-label']}>{perm.label}</span>
                  <IconButton
                    size="Small"
                    className={styles['ppe__remove']}
                    aria-label={`Remove ${perm.label}`}
                    icon={<Icon size="16" glyph={<TrashCanOutlineIcon />} />}
                    onClick={() => removePermission(perm.id)}
                  />
                </li>
              ))}
            </ul>
          )}
          <div className={styles['ppe__add-row']} ref={permRef}>
            <Button
              emphasis="Secondary"
              size="Small"
              leadingIcon={<Icon size="16" glyph={<PlusIcon />} />}
              disabled={unusedPermissions.length === 0}
              aria-expanded={permOpen}
              aria-haspopup="menu"
              onClick={() => setPermOpen((open) => !open)}
            >
              Add permission
            </Button>
            {permOpen && unusedPermissions.length > 0 && (
              <div className={styles['ppe__perm-menu']}>
                <PopoverMenu aria-label="Add permission">
                  {unusedPermissions.map((perm) => (
                    <MenuItem
                      key={perm.id}
                      label={perm.label}
                      secondaryLabel={perm.description}
                      secondaryLabelPosition="Below"
                      leadingElement={false}
                      onClick={() => addPermission(perm)}
                    />
                  ))}
                </PopoverMenu>
              </div>
            )}
          </div>
        </div>

        <p className={styles['ppe__help']}>
          Evaluation order: Team permission policies → System / team schemes
          (fallback when no team policy applies).
        </p>
      </section>

      {onDelete && (
        <>
          <div className={styles['ppe__divider']} role="separator" />
          <div className={styles['ppe__delete-row']}>
            <Button
              emphasis="Tertiary"
              size="Small"
              destructive
              leadingIcon={<Icon size="16" glyph={<TrashCanOutlineIcon />} />}
              onClick={onDelete}
            >
              Delete policy
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
