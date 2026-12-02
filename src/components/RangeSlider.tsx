import * as Slider from '@radix-ui/react-slider';
import type { SliderScale } from '../domain/stats';
import styles from './RangeSlider.module.css';

/** Must match the thumb width in the stylesheet: charts above the slider inset by half of it. */
export const THUMB_SIZE = 16;

interface RangeSliderProps {
  scale: SliderScale;
  value: readonly [number, number];
  label: string;
  onChange: (value: [number, number]) => void;
}

export function RangeSlider({ scale, value, label, onChange }: RangeSliderProps) {
  return (
    <Slider.Root
      className={styles.root}
      min={scale.min}
      max={scale.max}
      step={scale.step}
      value={[...value]}
      onValueChange={([min, max]) => onChange([min ?? scale.min, max ?? scale.max])}
    >
      <Slider.Track className={styles.track}>
        <Slider.Range className={styles.range} />
      </Slider.Track>
      <Slider.Thumb className={styles.thumb} aria-label={`Minimum ${label}`} />
      <Slider.Thumb className={styles.thumb} aria-label={`Maximum ${label}`} />
    </Slider.Root>
  );
}
