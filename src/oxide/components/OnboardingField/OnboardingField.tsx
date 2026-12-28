import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import AlertOutlineIcon from '@mattermost/compass-icons/components/alert-outline';
import CheckIcon from '@mattermost/compass-icons/components/check';
import EyeOffOutlineIcon from '@mattermost/compass-icons/components/eye-off-outline';
import EyeOutlineIcon from '@mattermost/compass-icons/components/eye-outline';
import { Icon } from '@mattermost/compass-ui/components/icon';
import { Spinner } from '@mattermost/compass-ui/components/spinner';
import styles from './OnboardingField.module.scss';

export type OnboardingFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'value' | 'type'
> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'url' | 'email' | 'password' | 'number';
  /** Faint helper line under the field. */
  helper?: ReactNode;
  /** Helper state: `busy` shows a spinner, `found` a Sky check. */
  helperTone?: 'default' | 'busy' | 'found';
  error?: string;
};

/**
 * `OnboardingTextField` (onboarding.md): 52 high, floating label, on-dark
 * fill and border, Sky focus ring, `alert-outline` error row. Password fields
 * get the eye toggle.
 *
 * Prototype-only: Compass `TextInput` is drawn for the center channel and has
 * no on-dark surface treatment.
 */
export default function OnboardingField({
  label,
  value,
  onChange,
  type = 'text',
  helper,
  helperTone = 'default',
  error,
  readOnly,
  onFocus,
  onBlur,
  id,
  ...rest
}: OnboardingFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const floated = focused || value.length > 0;
  const isPassword = type === 'password';

  const rootClass = [
    styles['onboarding-field'],
    floated && styles['onboarding-field--floated'],
    focused && styles['onboarding-field--focused'],
    error && styles['onboarding-field--error'],
    readOnly && styles['onboarding-field--read-only'],
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={rootClass}>
      <div className={styles['onboarding-field__control']}>
        <label className={styles['onboarding-field__label']} htmlFor={inputId}>
          {label}
        </label>
        <input
          {...rest}
          id={inputId}
          className={styles['onboarding-field__input']}
          type={isPassword && revealed ? 'text' : type}
          value={value}
          readOnly={readOnly}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || helper ? messageId : undefined}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(event) => onChange(event.target.value)}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
        {isPassword ? (
          <button
            type="button"
            className={styles['onboarding-field__accessory']}
            onClick={() => setRevealed((r) => !r)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            aria-pressed={revealed}
          >
            <Icon
              glyph={revealed ? <EyeOffOutlineIcon /> : <EyeOutlineIcon />}
              size="20"
            />
          </button>
        ) : null}
      </div>
      {error ? (
        <div
          id={messageId}
          className={[
            styles['onboarding-field__message'],
            styles['onboarding-field__message--error'],
          ].join(' ')}
          role="alert"
        >
          <Icon glyph={<AlertOutlineIcon />} size="12" />
          {error}
        </div>
      ) : helper ? (
        <div
          id={messageId}
          className={[
            styles['onboarding-field__message'],
            helperTone === 'found' &&
              styles['onboarding-field__message--found'],
          ]
            .filter(Boolean)
            .join(' ')}
          aria-live="polite"
        >
          {helperTone === 'busy' ? <Spinner size="12" inverted /> : null}
          {helperTone === 'found' ? (
            <Icon glyph={<CheckIcon />} size="12" />
          ) : null}
          {helper}
        </div>
      ) : null}
    </div>
  );
}
