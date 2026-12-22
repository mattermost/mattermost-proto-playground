import { SegmentedControl } from '@mattermost/compass-ui/components/segmented-control';
import type { DeviceFormFactor } from '@/components/layout/MobileDeviceFrame';

const OPTIONS = [
  { key: 'phone', label: 'Phone' },
  { key: 'tablet', label: 'Tablet' },
];

interface FormFactorControlProps {
  value: DeviceFormFactor;
  onChange: (next: DeviceFormFactor) => void;
}

export default function FormFactorControl({
  value,
  onChange,
}: FormFactorControlProps) {
  return (
    <SegmentedControl
      role="radiogroup"
      size="small"
      options={OPTIONS}
      value={value}
      onChange={(key) => onChange(key as DeviceFormFactor)}
      aria-label="Device form factor"
    />
  );
}
