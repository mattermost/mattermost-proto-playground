import InformationOutlineIcon from '@mattermost/compass-icons/components/information-outline';
import Icon from '@/components/ui/Icon/Icon';
import styles from './MissingValuesBanner.module.scss';

export interface MissingValuesBannerProps {
  onAdd: () => void;
}

export default function MissingValuesBanner({ onAdd }: MissingValuesBannerProps) {
  return (
    <div className={styles['missing-banner']} role="status">
      <Icon size="12" glyph={<InformationOutlineIcon />} />
      <p className={styles['missing-banner__text']}>
        Channel attribute values are missing
      </p>
      <button type="button" className={styles['missing-banner__add']} onClick={onAdd}>
        Add values
      </button>
    </div>
  );
}
