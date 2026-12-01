import { useEffect, useRef, useState } from 'react';
import { Button } from '@mattermost/compass-ui/components/button';
import { Modal, ModalOverlay } from '@mattermost/compass-ui/components/modal';
import { Select } from '@mattermost/compass-ui/components/select';
import { TextArea } from '@mattermost/compass-ui/components/text-area';
import { TextInput } from '@mattermost/compass-ui/components/text-input';
import {
  defaultAgentName,
  type NewAgent,
  type SpaceAgent,
} from '../spaceAgents';
import styles from './AddAgentModal.module.scss';

const READS = [
  'Everything in this Space you can open',
  'Only the runs',
  'Only the channels',
  'Only the pages',
];

export interface AddAgentModalProps {
  open: boolean;
  spaceName: string;
  /** What the playbook calls a run here: Mission, Incident… */
  runWord?: string;
  /** The agent that runs the Space, if there is one. */
  lead?: SpaceAgent;
  onClose: () => void;
  onAdd: (agent: NewAgent) => void;
}

/**
 * Add an agent to a Space: say what it should do, and it starts. It reads
 * only what the person who added it can open.
 */
export function AddAgentModal({
  open,
  spaceName,
  runWord = 'run',
  lead,
  onClose,
  onAdd,
}: AddAgentModalProps) {
  const jobRef = useRef<HTMLTextAreaElement>(null);
  const [job, setJob] = useState('');
  const [name, setName] = useState('');
  const [reads, setReads] = useState(READS[0]!);
  const [reportsTo, setReportsTo] = useState<string>(lead?.id ?? 'me');
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (open) setReportsTo(lead?.id ?? 'me');
  }, [open, lead]);

  const word = runWord.toLowerCase();
  const examples = [
    'Draft the SITREP every 6 hours',
    `Warn me when a ${word} falls behind`,
    'Summarize new posts in the channels every hour',
    `Find an owner for any task with none`,
  ];

  const reset = () => {
    setJob('');
    setName('');
    setReads(READS[0]!);
    setTried(false);
  };

  const add = () => {
    if (!job.trim()) {
      setTried(true);
      jobRef.current?.focus();
      return;
    }
    onAdd({
      job,
      name,
      reads,
      reportsTo: reportsTo === 'me' ? undefined : reportsTo,
    });
  };

  return (
    <ModalOverlay open={open} onClose={onClose} onExited={reset}>
      <Modal
        title="Add an agent"
        subtitle={spaceName}
        onClose={onClose}
        initialFocusRef={jobRef}
        footer={
          <>
            <Button emphasis="tertiary" onClick={onClose}>
              Cancel
            </Button>
            <Button emphasis="primary" onClick={add}>
              Add agent
            </Button>
          </>
        }
      >
        <div className={styles['add-agent']}>
          <TextArea
            ref={jobRef}
            label="What should this agent do?"
            placeholder="Tell it the job in a sentence"
            value={job}
            invalid={tried && !job.trim()}
            message={
              tried && !job.trim() ? 'Say what the agent should do.' : undefined
            }
            messageTone="error"
            onChange={(event) => setJob(event.target.value)}
          />
          <div className={styles['add-agent__examples']}>
            <span className={styles['add-agent__hint']}>Try</span>
            {examples.map((example) => (
              <Button
                key={example}
                emphasis="tertiary"
                size="x-small"
                onClick={() => {
                  setJob(example);
                  jobRef.current?.focus();
                }}
              >
                {example}
              </Button>
            ))}
          </div>
          <TextInput
            label="Name (optional)"
            placeholder={job.trim() ? defaultAgentName(job) : 'SITREP agent'}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <div className={styles['add-agent__row']}>
            <Select
              className={styles['add-agent__field']}
              label="It can read"
              value={reads}
              zIndex={40}
              onChange={(value) => setReads(String(value))}
              options={READS.map((item) => ({ value: item, label: item }))}
            />
            <Select
              className={styles['add-agent__field']}
              label="Takes work from"
              value={reportsTo}
              zIndex={40}
              onChange={(value) => setReportsTo(String(value))}
              options={[
                ...(lead
                  ? [
                      {
                        value: lead.id,
                        label: lead.name,
                        secondaryLabel: 'It can hand this agent work',
                      },
                    ]
                  : []),
                { value: 'me', label: 'Only you' },
              ]}
            />
          </div>
          <p className={styles['add-agent__hint']}>
            It reads only what you can open, and reports back on the Space’s
            Agents page.
          </p>
        </div>
      </Modal>
    </ModalOverlay>
  );
}
