import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { useOxide } from '../../OxideProvider';
import { cx } from '../../utils/cx';
import styles from './OxideIconButton.module.scss';

/** Which theme roles colour the glyph. */
export type OxideIconButtonTone = 'sidebar' | 'header' | 'surface';

export interface OxideIconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> {
  /** A compass-icons glyph, e.g. `<PlusIcon />`. */
  glyph: ReactNode;
  /** Accessible name (there is no visible label). */
  label: string;
  /**
   * `sidebar` on the Home list, `header` on denim headers (channel, Search),
   * `surface` on center-channel screens and sheets. Default `header`.
   */
  tone?: OxideIconButtonTone;
  /** Back buttons draw one step larger (HeaderBackGlyph). */
  back?: boolean;
  /** Filled state (unread filter on, menu open). */
  pressed?: boolean;
}

/**
 * Header icon button (classic chrome "Header icon wells"): 44 hit target.
 * Android draws a bare 20 glyph; iOS 26 draws a 44 glass well around a 24
 * glyph. Use it for every header, list-header and sheet title-bar icon.
 */
const OxideIconButton = forwardRef<HTMLButtonElement, OxideIconButtonProps>(
  function OxideIconButton(
    {
      glyph,
      label,
      tone = 'header',
      back = false,
      pressed,
      className,
      ...rest
    },
    ref,
  ) {
    const { platform } = useOxide();
    const glass = platform === 'ios';
    return (
      <button
        {...rest}
        ref={ref}
        type="button"
        aria-label={label}
        aria-pressed={pressed}
        className={cx(
          styles['oxide-icon-button'],
          styles[`oxide-icon-button--${tone}`],
          glass && styles['oxide-icon-button--glass'],
          pressed && styles['oxide-icon-button--pressed'],
          className,
        )}
      >
        <Icon glyph={glyph} size={glass || back ? '24' : '20'} />
      </button>
    );
  },
);

export default OxideIconButton;
