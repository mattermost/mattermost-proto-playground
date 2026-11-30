import type { SpaceMeasure } from './spaceConcepts';
import type { OrgMeasure } from './spaceTemplates';

/**
 * What a metric reads the moment it's added to a Space: nothing has finished
 * yet, so timings have no data and counts start at zero.
 */
export function startingReadout(org: OrgMeasure, tasks = 0): SpaceMeasure {
  const base = {
    id: org.id,
    name: org.name,
    label: org.label,
    kind: org.kind,
    binding: org.definition,
    target: org.target.toLowerCase(),
  };
  switch (org.kind) {
    case 'timing':
      return { ...base, result: 'no-data' };
    case 'count':
      return { ...base, value: '0', result: 'met' };
    case 'freshness':
      return { ...base, value: 'Updated just now', result: 'met' };
    case 'progress': {
      const value =
        org.id === 'tasks-done'
          ? `0 of ${tasks} tasks`
          : org.id === 'missions-complete'
            ? '0 of 0 missions'
            : org.id === 'acknowledged'
              ? '0 of 12 people'
              : 'Nothing counted yet';
      return {
        ...base,
        value,
        progress: 0,
        result: org.id === 'tasks-done' && tasks === 0 ? 'no-data' : 'running',
      };
    }
  }
}
