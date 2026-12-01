import type { UseCaseId } from './environments';
import type { TaskStatus } from './spacesData';

/** A task assigned to the person viewing the prototype, from any Space. */
export interface MyTask {
  id: string;
  title: string;
  /** The Space and run it comes from. */
  space: string;
  run: string;
  due: string;
  dueSoon?: boolean;
  status: TaskStatus;
  note?: string;
}

/** Illustrative: what "Assigned to me" would hold in each use case. */
const MY_TASKS: Record<UseCaseId, MyTask[]> = {
  a: [
    {
      id: 'm1',
      title: 'Answer the Ops agent: stretch MSN-102 or bring MSN-105 forward',
      space: 'Operation BLUE HARBOR',
      run: 'MSN-104 ISR Orbit',
      due: 'Now',
      dueSoon: true,
      status: 'todo',
      note: 'Asked 4 min ago',
    },
    {
      id: 'm2',
      title: 'Review the SITREP 1800Z draft',
      space: 'Operation BLUE HARBOR',
      run: 'SITREP',
      due: 'Today 18:00',
      status: 'in-progress',
    },
    {
      id: 'm3',
      title: 'Confirm the tanker offload plan',
      space: 'Operation BLUE HARBOR',
      run: 'Divert',
      due: 'Tomorrow',
      status: 'todo',
    },
    {
      id: 'm4',
      title: 'Approve the Night Transit convoy escort',
      space: 'Operation BLUE HARBOR',
      run: 'Intercept',
      due: 'Fri 21 Nov',
      status: 'todo',
    },
  ],
  b: [
    {
      id: 'm1',
      title: 'Sign off the exercise injects for day 2',
      space: 'Exercise CRIMSON ONE',
      run: 'Exercise control',
      due: 'Today 15:00',
      dueSoon: true,
      status: 'todo',
    },
    {
      id: 'm2',
      title: 'Brief the partner liaison',
      space: 'Exercise CRIMSON ONE',
      run: 'Force-on-force',
      due: 'Tomorrow',
      status: 'in-progress',
    },
  ],
  c: [
    {
      id: 'm1',
      title: 'Brief the CISO at 16:00',
      space: 'Ransomware case INC-1120',
      run: 'Contain',
      due: 'Due in 90 min',
      dueSoon: true,
      status: 'todo',
    },
    {
      id: 'm2',
      title: 'Approve the customer notification',
      space: 'Ransomware case INC-1120',
      run: 'Notify',
      due: 'Today 17:00',
      status: 'todo',
    },
  ],
  d: [
    {
      id: 'm1',
      title: 'Review the regional failover runbook',
      space: 'DR Library and Failover Event',
      run: 'Runbook update',
      due: 'Today',
      status: 'in-progress',
    },
    {
      id: 'm2',
      title: 'Refresh the contact tree',
      space: 'DR Library and Failover Event',
      run: 'Runbook update',
      due: 'Overdue',
      dueSoon: true,
      status: 'todo',
    },
  ],
  e: [
    {
      id: 'm1',
      title: 'Triage the high-severity dependency alerts',
      space: 'Dependency Vulnerability Sprint',
      run: 'Sprint',
      due: 'Today',
      dueSoon: true,
      status: 'todo',
    },
    {
      id: 'm2',
      title: 'Merge the lodash upgrade',
      space: 'Dependency Vulnerability Sprint',
      run: 'Sprint',
      due: 'Tomorrow',
      status: 'in-progress',
    },
  ],
};

export function myTasksFor(useCase: UseCaseId): MyTask[] {
  return MY_TASKS[useCase];
}
