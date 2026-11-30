import type { ReactNode } from 'react';
import type {
  DashboardSection,
  OrgMeasure,
  SpaceComponent,
} from '../spaceTemplates';

export type Spot = { sectionId: string; col: number };

/** One widget: the dashboard draws its chrome, the caller supplies the body. */
export interface DashboardItem {
  id: string;
  title: string;
  /** Shown right after the title, e.g. a count tag. */
  titleExtra?: ReactNode;
  aside?: ReactNode;
  /** Adds Edit to the ⋯ menu. */
  onEdit?: () => void;
  /** More ⋯ menu items, listed first: Link a channel, Link a run… */
  actions?: { label: string; glyph: ReactNode; onSelect: () => void }[];
  body: ReactNode;
}

/** A tile in the add tray. */
export interface AddOption {
  key: string;
  label: string;
  detail: string;
  glyph: ReactNode;
  disabled?: boolean;
  onAdd: (spot: Spot) => void;
}

export function locate(sections: DashboardSection[], id: string) {
  for (const section of sections) {
    for (let col = 0; col < section.columns.length; col += 1) {
      const index = section.columns[col]!.indexOf(id);
      if (index >= 0) return { section, col, index };
    }
  }
  return null;
}

export function withoutId(
  sections: DashboardSection[],
  id: string,
): DashboardSection[] {
  return sections.map((section) => ({
    ...section,
    columns: section.columns.map((col) => col.filter((item) => item !== id)),
  }));
}

/** Puts a widget in a column, before `beforeId` or at the end. */
export function placeAt(
  sections: DashboardSection[],
  id: string,
  to: Spot,
  beforeId?: string,
): DashboardSection[] {
  if (beforeId === id) return sections;
  return withoutId(sections, id).map((section) => {
    if (section.id !== to.sectionId) return section;
    return {
      ...section,
      columns: section.columns.map((col, c) => {
        if (c !== to.col) return col;
        const at = beforeId ? col.indexOf(beforeId) : -1;
        return at < 0
          ? [...col, id]
          : [...col.slice(0, at), id, ...col.slice(at)];
      }),
    };
  });
}

/** An existing Space's overview: built-in widgets plus text people add. */
export interface OverviewBoard {
  sections: DashboardSection[];
  texts: SpaceComponent[];
  /** Metrics added from the library, by id. */
  metrics?: string[];
  /** Metrics defined here with New metric. */
  newMetrics?: OrgMeasure[];
}

export function defaultOverviewBoard(): OverviewBoard {
  return {
    sections: [
      {
        id: 'overview-1',
        layout: '2',
        split: 0.64,
        columns: [
          ['attention', 'owned', 'missions', 'incidents'],
          ['agent', 'measures', 'channels', 'pages'],
        ],
      },
    ],
    texts: [],
  };
}
