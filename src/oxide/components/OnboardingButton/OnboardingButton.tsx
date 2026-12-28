import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import styles from './OnboardingButton.module.scss';

export type OnboardingButtonVariant = 'primary' | 'secondary' | 'link';

export interface OnboardingButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> {
  /**
   * `primary`: Marigold, black text, full width (one per screen).
   * `secondary`: White 32% outline (SSO, Add a server).
   * `link`: Sky text link with a 44 pt target.
   */
  variant?: OnboardingButtonVariant;
  /** Spinner + busy label; stays a button so Cancel-style flows keep working. */
  loading?: boolean;
  leadingIcon?: ReactNode;
  children: ReactNode;
}

/**
 * Buttons on the Denim brand surface (onboarding.md "Components"). A Compass
 * `Button` with the on-dark colours set through its custom properties.
 */
export default function OnboardingButton({
  variant = 'primary',
  loading,
  leadingIcon,
  className,
  children,
  ...rest
}: OnboardingButtonProps) {
  return (
    <Button
      {...rest}
      emphasis={variant === 'link' ? 'link' : 'primary'}
      size={variant === 'link' ? 'medium' : 'large'}
      loading={loading}
      leadingIcon={leadingIcon}
      className={[
        styles['onboarding-button'],
        styles[`onboarding-button--${variant}`],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </Button>
  );
}
