import { tagLetter } from '../domain/format';
import styles from './TagBadge.module.css';

/** The letter that marks a selected experiment in every view. */
interface TagBadgeProps {
  slot: number;
  empty?: boolean;
  small?: boolean;
}

export function TagBadge({ slot, empty = false, small = false }: TagBadgeProps) {
  return (
    <span
      className={styles.badge}
      data-empty={empty || undefined}
      data-small={small || undefined}
      aria-hidden="true"
    >
      {tagLetter(slot)}
    </span>
  );
}
