/** Shared Oxide domain types used by kit components and fixtures. */

export type OxidePresence = 'online' | 'away' | 'dnd' | 'offline';

/** Channel types as the sidebar draws them. */
export type OxideChannelKind =
  'public' | 'private' | 'direct' | 'group' | 'archived';

/** Outbox state of one of my posts (Queued → Sending → Sent | Failed). */
export type OxideDelivery = 'queued' | 'sending' | 'sent' | 'failed';
