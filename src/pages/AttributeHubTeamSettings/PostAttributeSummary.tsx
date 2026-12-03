import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { MessageActions } from '@mattermost/compass-ui';
import AlertCircleOutlineIcon from '@mattermost/compass-icons/components/alert-circle-outline';
import AlertOutlineIcon from '@mattermost/compass-icons/components/alert-outline';
import CogOutlineIcon from '@mattermost/compass-icons/components/cog-outline';
import LockOutlineIcon from '@mattermost/compass-icons/components/lock-outline';
import PlusIcon from '@mattermost/compass-icons/components/plus';
import Chip from '@/components/ui/Chip/Chip';
import Icon from '@/components/ui/Icon/Icon';
import Tag from '@/components/ui/LabelTag/LabelTag';
import UserAvatar from '@/components/ui/UserAvatar/UserAvatar';
import ClassificationPill from '@/pages/attribute-system/ClassificationPill';
import {
  postDisplayIncludes,
  resolvePostDisplayMode,
  type DisplayWhere,
  type HubAttribute,
} from '@/pages/AttributeManagementHub/hubData';
import PostAttributesPanel from './PostAttributesPanel';
import { HeaderAttributeChipHint } from './PostHeaderAttributeChips';
import { buildPostAttributeAddMenuRows } from './postAttributeAddMenu';
import {
  composerValueFromStored,
  type ComposerAttributeSeed,
} from './composerAttributeValue';
import { composerAssigneeById } from './composerAssignees';
import {
  isRestrictedValue,
  postBinding,
  resolvePostShowWhere,
  valueLabel,
  type PostAttributeValue,
  type PostCustomAttribute,
  type ThreadDemoPost,
} from './postViewData';
import styles from './PostAttributeSummary.module.scss';

const MAX_VISIBLE = 2;

export interface PostAttributeSummaryProps {
  post: ThreadDemoPost;
  postAttributesById: Map<string, HubAttribute>;
  /** Message body — rendered relative to the expandable detail list. */
  children?: ReactNode;
  onEditAttribute?: (attributeId: string) => void;
  onRemoveAttribute?: (attributeId: string) => void;
  onRemoveCustomAttribute?: (id: string) => void;
  onRenameCustomAttribute?: (id: string, name: string) => void;
  onUpdateCustomAttribute?: (
    id: string,
    patch: Partial<Pick<PostCustomAttribute, 'name' | 'selectedValueId'>>,
  ) => void;
  onAddCustomAttributeValue?: (id: string, label: string) => void;
  onUpdateAttributeValue?: (attributeId: string, valueId: string) => void;
  showWhereById?: Record<string, DisplayWhere[]>;
  /** Opens the add-attribute picker; receives the + Add attribute button. */
  onAddAttributeClick?: (anchor: HTMLElement) => void;
  /**
   * Viewer can create/modify attributes (channel admin). Once every attribute
   * is on the post, the Add button becomes "Manage attributes" for them and is
   * hidden for everyone else.
   */
  onManageAttributes?: () => void;
  /**
   * Opens the full attributes editor (modal). Used by the hover card Edit
   * button — hover itself is read-only.
   */
  onEditAttributes?: () => void;
  /** Start with the full attribute list open (edit surfaces). */
  defaultExpanded?: boolean;
  /** Where the expanded list sits relative to the message body. Default: below. */
  detailsPlacement?: 'below' | 'above';
  /** Hide collapsed pills (useful when the open panel is the primary surface). */
  hideSummary?: boolean;
  /** Value control in the expanded list — see PostAttributesPanel. */
  valueControl?: 'text' | 'chip';
  /** Opens this attribute's value picker (just added). */
  autoOpenAttributeId?: string | null;
  classificationCeiling?: string;
}

type HoverPair = {
  key: string;
  name: string;
  value: string;
};

function orderedInstances(
  attributes: PostAttributeValue[],
): PostAttributeValue[] {
  const classification = attributes.find(
    (row) => row.attributeId === 'classification',
  );
  const rest = attributes.filter(
    (row) => row.attributeId !== 'classification',
  );
  return classification ? [classification, ...rest] : rest;
}

/**
 * Collapsed attribute pills under the message header. Hover shows a read-only
 * attribute/value popover with Edit; Edit opens the full attributes modal.
 */
export default function PostAttributeSummary({
  post,
  postAttributesById,
  children,
  onEditAttribute,
  onRemoveAttribute,
  onRemoveCustomAttribute,
  onRenameCustomAttribute,
  onUpdateCustomAttribute,
  onAddCustomAttributeValue,
  onUpdateAttributeValue,
  showWhereById = {},
  onAddAttributeClick,
  onManageAttributes,
  onEditAttributes,
  defaultExpanded = false,
  detailsPlacement = 'below',
  hideSummary = false,
  valueControl,
  autoOpenAttributeId,
  classificationCeiling,
}: PostAttributeSummaryProps) {
  const [expanded] = useState(defaultExpanded);
  const [hoverOpen, setHoverOpen] = useState(false);
  const [hoverCardStyle, setHoverCardStyle] = useState<CSSProperties | null>(
    null,
  );
  const summaryRef = useRef<HTMLDivElement>(null);
  const hoverCardRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const hasAttributesToAdd = useMemo(
    () =>
      buildPostAttributeAddMenuRows(
        post,
        Array.from(postAttributesById.values()),
      ).some((row) => !row.attached),
    [post, postAttributesById],
  );

  const ordered = useMemo(
    () => orderedInstances(post.attributes),
    [post.attributes],
  );

  const hoverPairs = useMemo((): HoverPair[] => {
    const pairs: HoverPair[] = [];
    for (const instance of ordered) {
      const attribute = postAttributesById.get(instance.attributeId);
      if (!attribute) continue;
      pairs.push({
        key: instance.attributeId,
        name: attribute.name,
        value: valueLabel(attribute, instance.valueId),
      });
    }
    for (const custom of post.customAttributes ?? []) {
      const selected =
        custom.values.find((row) => row.id === custom.selectedValueId)?.label ??
        custom.values[0]?.label ??
        '—';
      pairs.push({
        key: custom.id,
        name: custom.name,
        value: selected,
      });
    }
    return pairs;
  }, [ordered, post.customAttributes, postAttributesById]);

  const headerCatalog = useMemo(() => {
    return ordered.filter((instance) => {
      const attribute = postAttributesById.get(instance.attributeId);
      if (!attribute) return false;
      const binding = postBinding(attribute);
      if (
        resolvePostDisplayMode(binding) === 'when-overridden' &&
        !instance.overridden
      ) {
        return false;
      }
      const showWhere = resolvePostShowWhere(
        attribute.id,
        showWhereById,
        binding?.showWhere,
      );
      return postDisplayIncludes(showWhere, 'Header');
    });
  }, [ordered, postAttributesById, showWhereById]);

  const headerCustom = useMemo(() => {
    return (post.customAttributes ?? []).filter((attribute) => {
      const showWhere = resolvePostShowWhere(
        attribute.id,
        showWhereById,
        attribute.showWhere,
      );
      return postDisplayIncludes(showWhere, 'Header');
    });
  }, [post.customAttributes, showWhereById]);

  const visibleCatalog = headerCatalog.slice(0, MAX_VISIBLE);
  const totalHeader = headerCatalog.length + headerCustom.length;
  const overflow =
    totalHeader - visibleCatalog.length > 0
      ? totalHeader - visibleCatalog.length
      : 0;

  const hasAnyAttributes =
    post.attributes.length > 0 || (post.customAttributes?.length ?? 0) > 0;

  const stopBubble = (event: MouseEvent) => {
    event.stopPropagation();
  };

  const openHover = () => {
    if (!onEditAttributes || hoverPairs.length === 0) return;
    if (closeTimerRef.current != null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setHoverOpen(true);
  };

  const scheduleCloseHover = () => {
    if (closeTimerRef.current != null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setHoverOpen(false);
      closeTimerRef.current = null;
    }, 120);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current != null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Portal + fixed positioning so sibling message pills cannot paint over the card.
  useLayoutEffect(() => {
    if (!hoverOpen) {
      setHoverCardStyle(null);
      return;
    }

    const update = () => {
      const anchor = summaryRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      setHoverCardStyle({
        position: 'fixed',
        top: rect.bottom,
        left: rect.left,
      });
    };

    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [hoverOpen]);

  // Native listeners so hover works even when React synthetic enter is skipped
  // (e.g. nested inside a clickable message wrapper).
  useEffect(() => {
    const node = summaryRef.current;
    if (!node || !onEditAttributes) return;
    const onEnter = () => {
      if (hoverPairs.length === 0) return;
      if (closeTimerRef.current != null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setHoverOpen(true);
    };
    const onLeave = () => {
      if (closeTimerRef.current != null) {
        window.clearTimeout(closeTimerRef.current);
      }
      closeTimerRef.current = window.setTimeout(() => {
        setHoverOpen(false);
        closeTimerRef.current = null;
      }, 120);
    };
    node.addEventListener('pointerenter', onEnter);
    node.addEventListener('pointerleave', onLeave);
    return () => {
      node.removeEventListener('pointerenter', onEnter);
      node.removeEventListener('pointerleave', onLeave);
    };
  }, [onEditAttributes, hoverPairs.length]);

  const details =
    expanded && hasAnyAttributes ? (
      <div
        className={[
          styles.details,
          detailsPlacement === 'above' ? styles['details--above'] : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={stopBubble}
      >
        <PostAttributesPanel
          post={post}
          variant="thread"
          onEditAttribute={onEditAttribute}
          onRemoveAttribute={onRemoveAttribute}
          onRemoveCustomAttribute={onRemoveCustomAttribute}
          onRenameCustomAttribute={onRenameCustomAttribute}
          onUpdateCustomAttribute={onUpdateCustomAttribute}
          onAddCustomAttributeValue={onAddCustomAttributeValue}
          onUpdateAttributeValue={onUpdateAttributeValue}
          valueControl={valueControl}
          autoOpenAttributeId={autoOpenAttributeId}
          classificationCeiling={classificationCeiling}
        />
        {onAddAttributeClick && hasAttributesToAdd && (
          <button
            type="button"
            className={styles['details__add']}
            data-tour-focus="post-attr-add"
            aria-label="Add attribute"
            onClick={(event) => {
              stopBubble(event);
              onAddAttributeClick(event.currentTarget);
            }}
          >
            <span className={styles['details__add-icon']} aria-hidden>
              <Icon size="16" glyph={<PlusIcon />} />
            </span>
            Add attribute
          </button>
        )}
        {!hasAttributesToAdd && onManageAttributes && (
          <button
            type="button"
            className={styles['details__add']}
            onClick={(event) => {
              stopBubble(event);
              onManageAttributes();
            }}
          >
            <span className={styles['details__add-icon']} aria-hidden>
              <Icon size="16" glyph={<CogOutlineIcon />} />
            </span>
            Manage attributes
          </button>
        )}
      </div>
    ) : null;

  const summary =
    !hideSummary && totalHeader > 0 ? (
      <div
        ref={summaryRef}
        className={styles['summary-wrap']}
        onMouseEnter={openHover}
        onMouseLeave={scheduleCloseHover}
        onFocus={openHover}
        onBlur={(event) => {
          if (
            event.relatedTarget instanceof Node &&
            (summaryRef.current?.contains(event.relatedTarget) ||
              hoverCardRef.current?.contains(event.relatedTarget))
          ) {
            return;
          }
          scheduleCloseHover();
        }}
      >
        <div
          className={styles.summary}
          role="group"
          aria-label="Post attributes"
          data-tour-focus="post-attr-pills"
          onClick={stopBubble}
        >
          {visibleCatalog.map((instance) => {
            const attribute = postAttributesById.get(instance.attributeId);
            if (!attribute) return null;

            if (attribute.id === 'classification') {
              return (
                <ClassificationPill
                  key={instance.attributeId}
                  valueId={instance.valueId}
                  label={valueLabel(attribute, instance.valueId)}
                  size="Small"
                />
              );
            }

            if (isRestrictedValue(instance.valueId)) {
              return (
                <Chip
                  key={instance.attributeId}
                  size="Small"
                  className={styles['summary__restricted']}
                  leadingIcon={<LockOutlineIcon size={12} />}
                  aria-label={`${attribute.name}: restricted`}
                >
                  Restricted
                </Chip>
              );
            }

            return (
              <Chip key={instance.attributeId} size="Small">
                {valueLabel(attribute, instance.valueId)}
              </Chip>
            );
          })}
          {overflow > 0 && (
            <Chip as="div" size="Small" className={styles['summary__overflow']}>
              +{overflow}
            </Chip>
          )}
        </div>

        {onEditAttributes &&
          hoverOpen &&
          hoverCardStyle &&
          createPortal(
            <div
              ref={hoverCardRef}
              className={styles['hover-card']}
              role="dialog"
              aria-label="Post attributes"
              style={hoverCardStyle}
              onClick={stopBubble}
              onMouseEnter={openHover}
              onMouseLeave={scheduleCloseHover}
              onFocus={openHover}
              onBlur={(event) => {
                if (
                  event.relatedTarget instanceof Node &&
                  (summaryRef.current?.contains(event.relatedTarget) ||
                    hoverCardRef.current?.contains(event.relatedTarget))
                ) {
                  return;
                }
                scheduleCloseHover();
              }}
            >
              <div className={styles['hover-card__header']}>
                <span className={styles['hover-card__title']}>Attributes</span>
                <button
                  type="button"
                  className={styles['hover-card__edit']}
                  onClick={() => {
                    setHoverOpen(false);
                    onEditAttributes();
                  }}
                >
                  Edit
                </button>
              </div>
              <div className={styles['hover-card__divider']} aria-hidden />
              <ul className={styles['hover-card__list']}>
                {hoverPairs.map((pair) => (
                  <li key={pair.key} className={styles['hover-card__row']}>
                    <span className={styles['hover-card__name']}>
                      {pair.name}
                    </span>
                    <span className={styles['hover-card__value']}>
                      {pair.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>,
            document.body,
          )}
      </div>
    ) : null;

  return (
    <>
      {summary}
      {detailsPlacement === 'above' && details}
      {children}
      {detailsPlacement === 'below' && details}
    </>
  );
}

/* ===========================================================================
 * Value display on posts. Channel · thread (the decided design) and the
 * Placement study both use these, so the fit, "+N" and hover card behave the
 * same in both.
 * ======================================================================== */

/** No post shows more than three values before "+N", however much room there is. */
export const MAX_VISIBLE_VALUES = 3;

export interface ResolvedAttribute {
  id: string;
  name: string;
  valueId: string;
  label: string;
  isClassification: boolean;
  /** User values: one id per person, in the order they were picked. */
  userIds?: string[];
}

export interface RowItem {
  key: string;
  node: ReactNode;
  /** Attribute name, shown as the chip's tooltip. */
  hint?: string;
}

/** Classification first (it is the marking), then the rest in post order. */
export function resolveAttributes(
  attributes: PostAttributeValue[],
  attributesById: Map<string, HubAttribute>,
  options: {
    customAttributes?: PostCustomAttribute[];
    /** Only values set to show on the post (display mode + Show where). */
    headerOnly?: boolean;
    showWhereById?: Record<string, DisplayWhere[]>;
  } = {},
): ResolvedAttribute[] {
  const {
    customAttributes = [],
    headerOnly = false,
    showWhereById = {},
  } = options;
  const resolved: ResolvedAttribute[] = [];
  for (const row of attributes) {
    const attribute = attributesById.get(row.attributeId);
    if (!attribute || row.valueId === '') continue;
    if (headerOnly) {
      const binding = postBinding(attribute);
      if (
        resolvePostDisplayMode(binding) === 'when-overridden' &&
        !row.overridden
      ) {
        continue;
      }
      const showWhere = resolvePostShowWhere(
        attribute.id,
        showWhereById,
        binding?.showWhere,
      );
      if (!postDisplayIncludes(showWhere, 'Header')) continue;
    }
    const userIds =
      attribute.type === 'User' && !isRestrictedValue(row.valueId)
        ? row.valueId
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean)
        : undefined;
    resolved.push({
      id: row.attributeId,
      name: attribute.name,
      valueId: row.valueId,
      label: valueLabel(attribute, row.valueId),
      isClassification: row.attributeId === 'classification',
      userIds: userIds && userIds.length > 0 ? userIds : undefined,
    });
  }
  for (const custom of customAttributes) {
    if (headerOnly) {
      const showWhere = resolvePostShowWhere(
        custom.id,
        showWhereById,
        custom.showWhere,
      );
      if (!postDisplayIncludes(showWhere, 'Header')) continue;
    }
    const label =
      custom.values.find((row) => row.id === custom.selectedValueId)?.label ??
      custom.values[0]?.label;
    if (!label) continue;
    resolved.push({
      id: custom.id,
      name: custom.name,
      valueId: custom.selectedValueId,
      label,
      isClassification: false,
    });
  }
  return [
    ...resolved.filter((item) => item.isClassification),
    ...resolved.filter((item) => !item.isClassification),
  ];
}

/** Composer chips for a post's current values (inline edit starts from these). */
export function composerSeedsFromPost(
  post: ThreadDemoPost,
  attributesById: Map<string, HubAttribute>,
): ComposerAttributeSeed[] {
  const seeds: ComposerAttributeSeed[] = [];
  for (const row of post.attributes) {
    const attribute = attributesById.get(row.attributeId);
    if (!attribute) continue;
    seeds.push({
      attributeId: row.attributeId,
      value: composerValueFromStored(attribute, row.valueId),
    });
  }
  return seeds;
}

/**
 * People value as one 20px chip: up to two stacked avatars, then the first
 * person's name and "+N" for the rest (the multi-select pattern).
 */
export function UserValueTag({ userIds }: { userIds: string[] }) {
  const people = userIds.map((id) => {
    const person = composerAssigneeById(id);
    return { id, name: person?.name ?? id, avatar: person?.avatar };
  });
  if (people.length === 0) return null;
  const label =
    people.length > 1
      ? `${people[0].name} +${people.length - 1}`
      : people[0].name;
  return (
    <Tag
      size="Small"
      label={label}
      className={[styles['value-tag'], styles['value-tag--user']].join(' ')}
      leadingIcon={
        <span className={styles['value-tag__avatars']}>
          {people.slice(0, 2).map((person) => (
            <span key={person.id} className={styles['value-tag__avatar']}>
              <UserAvatar
                src={person.avatar}
                alt={person.name}
                name={person.name}
                size="16"
              />
            </span>
          ))}
        </span>
      }
    />
  );
}

/** One value as a 20px chip (Compass Tag Small metrics), named in its tooltip. */
export function postValueTag(item: ResolvedAttribute): RowItem {
  let node: ReactNode;
  if (item.isClassification) {
    node = (
      <ClassificationPill
        valueId={item.valueId}
        label={item.label}
        size="Small Tag"
      />
    );
  } else if (isRestrictedValue(item.valueId)) {
    // Value changed to one the viewer isn't read into: swaps in place.
    node = (
      <Tag
        size="Small"
        label="Restricted"
        leadingIcon={<LockOutlineIcon size={12} />}
        className={[styles['value-tag'], styles['value-tag--restricted']].join(
          ' ',
        )}
      />
    );
  } else if (item.userIds) {
    node = <UserValueTag userIds={item.userIds} />;
  } else {
    node = <Tag size="Small" label={item.label} />;
  }
  return { key: item.id, node, hint: item.name };
}

function HoverCardValue({ item }: { item: ResolvedAttribute }) {
  if (item.isClassification) {
    return (
      <ClassificationPill
        valueId={item.valueId}
        label={item.label}
        size="Small Tag"
      />
    );
  }
  if (isRestrictedValue(item.valueId)) {
    return <span className={styles['hover-card__restricted']}>{item.label}</span>;
  }
  if (item.userIds) {
    // Every person as their own chip, spaced apart.
    return (
      <span className={styles['hover-card__users']}>
        {item.userIds.map((id) => (
          <UserValueTag key={id} userIds={[id]} />
        ))}
      </span>
    );
  }
  return <>{item.label}</>;
}

/**
 * Read-only card listing every value on the post. Edit is there only when the
 * viewer can edit the post (its author).
 */
export function AttributeHoverCard({
  attributes,
  enabled,
  onEdit,
  children,
  className,
  tourFocus,
}: {
  attributes: ResolvedAttribute[];
  enabled: boolean;
  onEdit?: () => void;
  children: ReactNode;
  className?: string;
  tourFocus?: string;
}) {
  const [open, setOpen] = useState(false);
  const [cardStyle, setCardStyle] = useState<CSSProperties | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);

  const cancelClose = () => {
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const show = () => {
    if (!enabled) return;
    cancelClose();
    setOpen(true);
  };
  const hide = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpen(false), 120);
  };

  useEffect(() => () => cancelClose(), []);
  useEffect(() => {
    if (!enabled) setOpen(false);
  }, [enabled]);

  const [above, setAbove] = useState(false);

  useLayoutEffect(() => {
    if (!open) {
      setCardStyle(null);
      setAbove(false);
      return undefined;
    }
    // Below the values; above them when the card would run off the bottom.
    const update = () => {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (!rect) return;
      const height = cardRef.current?.offsetHeight ?? 0;
      const flip =
        height > 0 &&
        rect.bottom + height + 8 > window.innerHeight &&
        rect.top - height - 8 > 0;
      setAbove(flip);
      setCardStyle(
        flip
          ? {
              position: 'fixed',
              bottom: window.innerHeight - rect.top,
              left: rect.left,
            }
          : { position: 'fixed', top: rect.bottom, left: rect.left },
      );
    };
    update();
    // Second pass once the card has rendered and has a height.
    const frame = window.requestAnimationFrame(update);
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open]);

  return (
    <div
      ref={anchorRef}
      className={[styles['value-row__anchor'], className]
        .filter(Boolean)
        .join(' ')}
      data-tour-focus={tourFocus}
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={show}
      onBlur={(event) => {
        if (cardRef.current?.contains(event.relatedTarget as Node)) return;
        hide();
      }}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
      // Focusable only when there is something to reveal, so keyboard users
      // reach the full list (and Edit) the same way hover does.
      role={enabled ? 'button' : 'presentation'}
      tabIndex={enabled ? 0 : undefined}
      aria-haspopup={enabled ? 'dialog' : undefined}
      aria-expanded={enabled ? open : undefined}
      aria-label={
        enabled
          ? `Attributes: ${attributes.map((item) => `${item.name} ${item.label}`).join(', ')}`
          : undefined
      }
    >
      {children}
      {open &&
        cardStyle &&
        createPortal(
          <div
            ref={cardRef}
            className={[
              styles['hover-card'],
              above ? styles['hover-card--above'] : '',
            ]
              .filter(Boolean)
              .join(' ')}
            role="dialog"
            aria-label="Post attributes"
            style={cardStyle}
            onPointerEnter={show}
            onPointerLeave={hide}
            onClick={(event) => event.stopPropagation()}
            onBlur={(event) => {
              if (anchorRef.current?.contains(event.relatedTarget as Node))
                return;
              hide();
            }}
          >
            <div className={styles['hover-card__header']}>
              <span className={styles['hover-card__title']}>Attributes</span>
              {onEdit && (
                <button
                  type="button"
                  className={styles['hover-card__edit']}
                  onClick={() => {
                    setOpen(false);
                    onEdit();
                  }}
                >
                  Edit
                </button>
              )}
            </div>
            <div className={styles['hover-card__divider']} aria-hidden />
            <ul className={styles['hover-card__list']}>
              {attributes.map((item) => (
                <li key={item.id} className={styles['hover-card__row']}>
                  <span className={styles['hover-card__name']}>
                    {item.name}
                  </span>
                  <span className={styles['hover-card__value']}>
                    <HoverCardValue item={item} />
                  </span>
                </li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
}

/** At most N values, or as many as fit on one line. Never wraps. */
export type RowMode = { kind: 'max'; count: number } | { kind: 'fit' };

/**
 * One line of values, then "+N". In fit mode it measures what fits (never
 * more than three) and collapses further as the line narrows. Hover (or focus)
 * shows the full list.
 */
export function AttributeRow({
  items,
  mode,
  hoverAttributes,
  onEdit,
  renderOverflow,
  hoverAlways = false,
  extraHidden = 0,
  extraLabel,
  minVisible = 1,
  hoverArea = 'row',
  rowClassName,
  tourFocus,
}: {
  items: RowItem[];
  mode: RowMode;
  hoverAttributes: ResolvedAttribute[];
  onEdit?: () => void;
  /** Overflow chip, in the same component as the values so it matches. */
  renderOverflow: (label: string) => ReactNode;
  /** Card on every hover; otherwise only when values are hidden. */
  hoverAlways?: boolean;
  /** Values left out on purpose, counted in the overflow chip. */
  extraHidden?: number;
  /** Overflow label when only `extraHidden` values are hidden, e.g. "3 same". */
  extraLabel?: (count: number) => string;
  /** Fewest values kept before "+N" takes over. 0 lets the row become "+N" alone. */
  minVisible?: number;
  /** `row`: the whole line opens the card. `values`: only the chips do. */
  hoverArea?: 'row' | 'values';
  /** Extra class on the visible list (e.g. a divider rule after the chips). */
  rowClassName?: string;
  tourFocus?: string;
}) {
  const [fitCount, setFitCount] = useState(items.length);
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const itemsKey = items.map((item) => item.key).join('|');

  useLayoutEffect(() => {
    if (mode.kind !== 'fit') return undefined;
    const container = containerRef.current;
    const measure = measureRef.current;
    if (!container || !measure) return undefined;
    const compute = () => {
      const available = container.clientWidth;
      const children = Array.from(measure.children) as HTMLElement[];
      const more = children.pop();
      const gap = parseFloat(getComputedStyle(measure).columnGap) || 0;
      const moreWidth = (more?.offsetWidth ?? 0) + gap;
      let used = 0;
      let count = 0;
      for (let index = 0; index < children.length; index += 1) {
        const width = children[index].offsetWidth + (index > 0 ? gap : 0);
        const isLast = index === children.length - 1;
        const reserve = isLast && extraHidden === 0 ? 0 : moreWidth;
        if (used + width + reserve > available) break;
        used += width;
        count += 1;
      }
      setFitCount(Math.max(minVisible, count));
    };
    compute();
    const observer = new ResizeObserver(compute);
    observer.observe(container);
    return () => observer.disconnect();
  }, [mode.kind, itemsKey, extraHidden, minVisible]);

  const visibleCount =
    mode.kind === 'max'
      ? Math.min(mode.count, items.length)
      : Math.min(fitCount, items.length, MAX_VISIBLE_VALUES);
  const hidden = items.length - visibleCount;
  const overflowCount = hidden + extraHidden;
  const overflowLabel =
    hidden === 0 && extraLabel
      ? extraLabel(overflowCount)
      : `+${overflowCount}`;
  const fill = mode.kind === 'fit';

  return (
    <div
      ref={containerRef}
      className={[styles['value-row'], fill ? styles['value-row--fill'] : '']
        .filter(Boolean)
        .join(' ')}
    >
      {fill && (
        <div
          ref={measureRef}
          className={[
            styles['value-row__list'],
            styles['value-row__measure'],
          ].join(' ')}
          aria-hidden
        >
          {items.map((item) => (
            <span key={item.key} className={styles['value-row__item']}>
              {item.node}
            </span>
          ))}
          <span className={styles['value-row__item']}>
            {renderOverflow(
              extraHidden > 0 && extraLabel ? extraLabel(9) : '+9',
            )}
          </span>
        </div>
      )}
      <AttributeHoverCard
        attributes={hoverAttributes}
        enabled={hoverAlways || overflowCount > 0}
        onEdit={onEdit}
        tourFocus={tourFocus}
        className={
          fill && hoverArea === 'row'
            ? styles['value-row__anchor--fill']
            : undefined
        }
      >
        <div
          className={[styles['value-row__list'], rowClassName]
            .filter(Boolean)
            .join(' ')}
          role="group"
          aria-label="Post attributes"
        >
          {items.slice(0, visibleCount).map((item) => (
            <span key={item.key} className={styles['value-row__item']}>
              {item.hint ? (
                <HeaderAttributeChipHint name={item.hint}>
                  {item.node}
                </HeaderAttributeChipHint>
              ) : (
                item.node
              )}
            </span>
          ))}
          {overflowCount > 0 && (
            <span className={styles['value-row__item']}>
              {renderOverflow(overflowLabel)}
            </span>
          )}
        </div>
      </AttributeHoverCard>
    </div>
  );
}

/**
 * The decided value row: 20px chips on one line, at most three, then "+N";
 * it collapses further into "+N" as the line narrows. Each chip names its
 * attribute in a tooltip; hovering the chips shows every value.
 */
export function PostAttributeValueRow({
  attributes,
  hoverAttributes = attributes,
  onEdit,
  tourFocus,
}: {
  attributes: ResolvedAttribute[];
  hoverAttributes?: ResolvedAttribute[];
  onEdit?: () => void;
  tourFocus?: string;
}) {
  if (attributes.length === 0) return null;
  return (
    <AttributeRow
      items={attributes.map(postValueTag)}
      mode={{ kind: 'fit' }}
      hoverAttributes={hoverAttributes}
      onEdit={onEdit}
      hoverAlways
      minVisible={0}
      hoverArea="values"
      tourFocus={tourFocus}
      renderOverflow={(label) => <Tag size="Small" label={label} />}
    />
  );
}

/** Short time for the gutter of a grouped post ("Today at 10:22 AM" → "10:22 AM"). */
function gutterTime(timestamp: string): string {
  return timestamp.replace(/^Today at\s+/i, '');
}

export interface AttributePostRowProps {
  post: ThreadDemoPost;
  postAttributesById: Map<string, HubAttribute>;
  showWhereById?: Record<string, DisplayWhere[]>;
  /**
   * Same author within the grouping window and the same values: the header
   * and values are hidden; the time shows in the gutter on hover.
   */
  consecutive?: boolean;
  /** Overrides post.timestamp (the center channel shows the short time). */
  timestamp?: string;
  actionsType?: 'Center Channel' | 'RHS';
  showActions?: boolean;
  onAddAttribute?: (anchor: HTMLElement) => void;
  /** More actions (…) — receives the button so a menu can anchor to it. */
  onMoreActions?: (anchor: HTMLElement) => void;
  /** Hover card Edit. Only the post's author gets it. */
  onEditAttributes?: () => void;
  /** Inline edit: replaces the values and the message with the editor. */
  editor?: ReactNode;
  footer?: ReactNode;
  className?: string;
  tourFocus?: string;
  /** Message body. */
  children: ReactNode;
}

/**
 * A post with its values on the author line, after the timestamp and any
 * BOT or priority tag, when the post list is wide enough (content ≥ 560px);
 * on their own line under the name when it is narrower. The list decides, not
 * the post: wrap posts in an element with the `post-list` container class.
 */
export function AttributePostRow({
  post,
  postAttributesById,
  showWhereById,
  consecutive = false,
  timestamp = post.timestamp,
  actionsType = 'Center Channel',
  showActions = true,
  onAddAttribute,
  onMoreActions,
  onEditAttributes,
  editor,
  footer,
  className,
  tourFocus,
  children,
}: AttributePostRowProps) {
  const shown = useMemo(
    () =>
      resolveAttributes(post.attributes, postAttributesById, {
        customAttributes: post.customAttributes,
        headerOnly: true,
        showWhereById,
      }),
    [post.attributes, post.customAttributes, postAttributesById, showWhereById],
  );
  const all = useMemo(
    () =>
      resolveAttributes(post.attributes, postAttributesById, {
        customAttributes: post.customAttributes,
      }),
    [post.attributes, post.customAttributes, postAttributesById],
  );
  const rowRef = useRef<HTMLDivElement>(null);
  const editing = editor != null;
  // Starting inline edit brings the editor into view.
  useEffect(() => {
    if (editing) rowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [editing]);
  const showValues = !consecutive && !editor && shown.length > 0;
  const valueRow = (where: 'inline' | 'own-line') =>
    showValues ? (
      <div
        className={[
          styles['post-row__values'],
          styles[`post-row__values--${where}`],
        ].join(' ')}
      >
        <PostAttributeValueRow
          attributes={shown}
          hoverAttributes={all}
          onEdit={onEditAttributes}
          tourFocus={tourFocus}
        />
      </div>
    ) : null;

  return (
    <div
      ref={rowRef}
      className={[
        styles['post-row'],
        consecutive ? styles['post-row--consecutive'] : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      data-post-id={post.id}
    >
      {showActions && !editor && (
        <div
          className={styles['post-row__actions']}
          role="presentation"
          onClick={(event) => event.stopPropagation()}
          onClickCapture={(event) => {
            if (!onMoreActions) return;
            const more = (event.target as HTMLElement).closest(
              'button[aria-label="More actions"]',
            );
            if (!more) return;
            event.stopPropagation();
            onMoreActions(more as HTMLElement);
          }}
        >
          <MessageActions type={actionsType} onAddAttribute={onAddAttribute} />
        </div>
      )}
      <div className={styles['post-row__gutter']}>
        {consecutive ? (
          <span className={styles['post-row__gutter-time']}>
            {gutterTime(timestamp)}
          </span>
        ) : (
          <UserAvatar
            src={post.avatarSrc || undefined}
            alt={post.avatarAlt}
            name={post.author}
            size="32"
          />
        )}
      </div>
      <div className={styles['post-row__content']}>
        {!consecutive && (
          <div className={styles['post-row__header']}>
            <span className={styles['post-row__name']}>{post.author}</span>
            {post.isBot && <Tag size="Small" casing="All Caps" label="Bot" />}
            <span className={styles['post-row__time']}>{timestamp}</span>
            {post.priority && (
              <Tag
                size="Small"
                casing="All Caps"
                type={post.priority === 'urgent' ? 'Danger' : 'Info'}
                label={post.priority === 'urgent' ? 'Urgent' : 'Important'}
                leadingIcon={
                  post.priority === 'urgent' ? (
                    <AlertOutlineIcon size={12} />
                  ) : (
                    <AlertCircleOutlineIcon size={12} />
                  )
                }
              />
            )}
            {valueRow('inline')}
          </div>
        )}
        {valueRow('own-line')}
        {editor ?? children}
        {footer != null && !editor && (
          <div className={styles['post-row__footer']}>{footer}</div>
        )}
      </div>
    </div>
  );
}
