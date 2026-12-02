import { useState, type KeyboardEvent } from 'react';
import { formatNumber, parseNumber } from '../domain/format';
import styles from './BoundInput.module.css';

interface BoundInputProps {
  label: string;
  value: number;
  decimals: number;
  /** False while the bound is resting at the edge of the data, i.e. not limiting anything. */
  active: boolean;
  align: 'start' | 'end';
  onCommit: (value: number) => void;
}

/** A typed alternative to dragging. Commits on Enter or blur; Escape or nonsense reverts. */
export function BoundInput({ label, value, decimals, active, align, onCommit }: BoundInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    const parsed = parseNumber(draft);
    if (parsed !== null) onCommit(parsed);
    setDraft(null);
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') event.currentTarget.blur();
    if (event.key === 'Escape') setDraft(null);
  };

  return (
    <input
      className={styles.input}
      type="text"
      inputMode="decimal"
      aria-label={label}
      data-active={active || undefined}
      data-align={align}
      value={draft ?? formatNumber(value, decimals)}
      onChange={(event) => setDraft(event.target.value)}
      onFocus={(event) => event.target.select()}
      onBlur={commit}
      onKeyDown={handleKey}
    />
  );
}
