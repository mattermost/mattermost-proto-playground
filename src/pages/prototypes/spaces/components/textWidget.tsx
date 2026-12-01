import { Markdown } from './Markdown';
import { TextEditor } from './Dashboard';
import type { DashboardItem } from './dashboardLayout';
import type { SpaceComponent } from '../spaceTemplates';
import styles from '../Spaces.module.scss';

/** A text widget: Markdown when reading, the editor while editing. */
export function textWidget(
  item: SpaceComponent,
  {
    editing,
    onEdit,
    onCancel,
    onSave,
  }: {
    editing: boolean;
    onEdit: () => void;
    onCancel: () => void;
    onSave: (next: SpaceComponent) => void;
  },
): DashboardItem {
  return {
    id: item.id,
    title: item.title ?? 'Notes',
    onEdit,
    body: (
      <div className={styles['spaces__panel-body']}>
        {editing ? (
          <TextEditor item={item} onCancel={onCancel} onSave={onSave} />
        ) : item.body ? (
          <Markdown text={item.body} />
        ) : (
          <p className={styles['spaces__note']}>
            Nothing written yet. Use ⋯ to edit.
          </p>
        )}
      </div>
    ),
  };
}
