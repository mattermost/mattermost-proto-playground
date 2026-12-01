import type { UseCaseId } from './environments';
import type { CreatedSpace } from './spaceTemplates';

/**
 * A second Space for the Air operations showcase, deliberately unlike
 * Operation BLUE HARBOR: standing instead of temporary, freshness instead of
 * health, no phases and no runs. Mostly documents, with a brief, its
 * channels and two metrics. BLUE HARBOR links to it from its Pages widget.
 */
const SOP_LIBRARY: CreatedSpace = {
  id: 'air-ops-sop',
  name: 'Air Ops SOP library',
  templateId: 'reference-library',
  templateName: 'Reference library',
  word: 'Library',
  tenure: 'standing',
  leadId: 'aarthur',
  status: 'freshness',
  runs: [],
  channels: ['air-ops-sop', 'sop-review'],
  measures: ['last-review', 'acknowledged'],
  pages: [
    { id: 'sop-start', title: 'Start here', updated: '2 days ago' },
    {
      id: 'sop-ife',
      title: 'In-flight emergency checklist',
      updated: 'Last week',
    },
    { id: 'sop-divert', title: 'Divert airfields', updated: 'Last week' },
    { id: 'sop-csar', title: 'CSAR standby brief', updated: '3 weeks ago' },
    {
      id: 'sop-comms',
      title: 'Comms plan and call signs',
      updated: 'Yesterday',
    },
  ],
  components: [
    {
      id: 'sop-brief',
      kind: 'text',
      title: 'How to use this library',
      body: [
        'Every operation links here instead of copying procedures in. Operations pin the version they flew with, so an after-action review reads the rules as they were.',
        '',
        '# Before an operation',
        '- Read **Start here** and the comms plan',
        '- Check the divert airfields for your ATO window',
        '',
        '> Found something out of date? Post in ~sop-review and tag the owner.',
      ].join('\n'),
    },
    { id: 'sop-pages', kind: 'pages' },
    { id: 'sop-metrics', kind: 'measures' },
    { id: 'sop-channels', kind: 'channels' },
  ],
  sections: [
    {
      id: 'sop-section-1',
      layout: '2',
      split: 0.62,
      columns: [
        ['sop-brief', 'sop-pages'],
        ['sop-metrics', 'sop-channels'],
      ],
    },
  ],
};

/** Spaces each use case starts with on top of its fixtures. */
export const SHOWCASE_SPACES: Partial<Record<UseCaseId, CreatedSpace[]>> = {
  a: [SOP_LIBRARY],
};
