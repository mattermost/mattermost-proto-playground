import { Fragment, type ReactNode } from 'react';

/**
 * Draws `@username` as a mention (`<strong>`) inside plain text. `PostRow`
 * and `FeedRow` colour those `strong`s as links. Non-string bodies pass
 * through unchanged.
 */
export function mentionText(body: ReactNode): ReactNode {
  if (typeof body !== 'string') return body;
  return body
    .split(/(@[\w.-]+)/g)
    .map((part, i) =>
      part.startsWith('@') ? (
        <strong key={i}>{part}</strong>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      ),
    );
}
