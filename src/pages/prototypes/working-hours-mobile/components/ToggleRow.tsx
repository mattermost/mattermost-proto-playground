import type { ComponentProps } from 'react';
import { Switch } from '@mattermost/compass-ui/components/switch';
import { MobileMenuItem } from '@mattermost/compass-proto';
import styles from '../WorkingHoursMobile.module.scss';

type Props = {
  label: string;
  secondaryLabel?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
} & Pick<
  ComponentProps<typeof MobileMenuItem>,
  'aria-expanded' | 'aria-controls' | 'divider'
>;

/** A settings toggle on the mobile menu-item row, with the switch in the trailing slot. */
export function ToggleRow({ checked, onChange, ...rest }: Props) {
  return (
    <MobileMenuItem
      {...rest}
      leadingElement={false}
      trailingElement
      trailingVisual={
        <span className={styles['mobile-form__switch']} aria-hidden>
          <Switch
            size="large"
            checked={checked}
            tabIndex={-1}
            onChange={() => undefined}
          />
        </span>
      }
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    />
  );
}
