import * as Select from '@radix-ui/react-select';
import { useId } from 'react';
import type { Model } from '../domain/model';
import type { Property } from '../domain/types';
import styles from './PropertySelect.module.css';

interface PropertySelectProps {
  model: Model;
  label: string;
  value: string;
  onChange: (propertyId: string) => void;
}

function Group({ label, properties }: { label: string; properties: readonly Property[] }) {
  return (
    <Select.Group>
      <Select.Label className={styles.groupLabel}>{label}</Select.Label>
      {properties.map((property) => (
        <Select.Item key={property.id} value={property.id} className={styles.item}>
          <Select.ItemText>{property.name}</Select.ItemText>
        </Select.Item>
      ))}
    </Select.Group>
  );
}

/** A native select would do the job, but its popup ignores the page's type scale and theme. */
export function PropertySelect({ model, label, value, onChange }: PropertySelectProps) {
  const labelId = useId();

  return (
    <span className={styles.field}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      <Select.Root value={value} onValueChange={onChange}>
        <Select.Trigger className={styles.trigger} aria-labelledby={labelId}>
          <Select.Value />
          <Select.Icon className={styles.icon}>
            <svg width="9" height="6" viewBox="0 0 9 6" aria-hidden="true">
              <path d="M1 1l3.5 3.5L8 1" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content className={styles.content} position="popper" sideOffset={4}>
            <Select.Viewport>
              <Group label="Measured properties" properties={model.dataset.outputs} />
              {model.families.map((family) => (
                <Group key={family.label} label={family.label} properties={family.properties} />
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </span>
  );
}
