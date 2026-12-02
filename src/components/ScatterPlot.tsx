import { scaleLinear, type ScaleLinear } from 'd3-scale';
import { memo, useMemo } from 'react';
import type { Model } from '../domain/model';
import { clamp } from '../domain/stats';
import type { Limit, Property, Spec } from '../domain/types';
import { useElementWidth } from '../hooks/useElementWidth';
import { DotPlot } from './DotPlot';
import { EnlargeIcon, ShrinkIcon, SwapIcon } from './icons';
import type { Linking } from './linking';
import { PropertySelect } from './PropertySelect';
import styles from './ScatterPlot.module.css';

const MARGIN = { top: 10, right: 14, bottom: 26 };
/** Average digit width at the tick font size, used to leave room for the widest label. */
const TICK_CHAR_WIDTH = 6.8;
const RADIUS = 5;
const TICKS = 5;

type Scale = ScaleLinear<number, number>;

function scaleFor(property: Property, range: [number, number]): Scale {
  const pad = (property.max - property.min) * 0.06 || 1;
  return scaleLinear()
    .domain([property.min - pad, property.max + pad])
    .range(range)
    .nice(TICKS);
}

/** Pixel spans, along one axis, that an active limit rules out. */
function excludedSpans(scale: Scale, limit: Limit | undefined): [number, number][] {
  const [d0, d1] = scale.domain() as [number, number];
  const spans: [number, number][] = [];
  if (limit?.min !== undefined) spans.push([scale(d0), scale(limit.min)]);
  if (limit?.max !== undefined) spans.push([scale(limit.max), scale(d1)]);
  return spans.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]);
}

interface ScatterPlotProps {
  model: Model;
  xId: string;
  yId: string;
  spec: Spec;
  linking: Linking;
  /** True when the chart has been given extra height. */
  enlarged: boolean;
  onAxisChange: (axis: 'x' | 'y', propertyId: string) => void;
  onSwapAxes: () => void;
  onToggleEnlarged: () => void;
}

export const ScatterPlot = memo(function ScatterPlot({
  model,
  xId,
  yId,
  spec,
  linking,
  enlarged,
  onAxisChange,
  onSwapAxes,
  onToggleEnlarged,
}: ScatterPlotProps) {
  const [plotRef, width] = useElementWidth<HTMLDivElement>();
  const height = Math.round(
    enlarged ? clamp(width * 0.64, 300, 700) : clamp(width * 0.42, 300, 440),
  );
  const xProperty = model.properties.get(xId)!;
  const yProperty = model.properties.get(yId)!;

  const { x, y, points } = useMemo(() => {
    const y = scaleFor(yProperty, [height - MARGIN.bottom, MARGIN.top]);
    const widestTick = Math.max(...y.ticks(TICKS).map((tick) => y.tickFormat(TICKS)(tick).length));
    const left = Math.round(widestTick * TICK_CHAR_WIDTH) + 14;
    const x = scaleFor(xProperty, [left, Math.max(left, width - MARGIN.right)]);
    const points = xProperty.values.map((value, row) => ({
      x: x(value),
      y: y(yProperty.values[row]!),
    }));
    return { x, y, points };
  }, [xProperty, yProperty, width, height]);

  const detail = useMemo(() => [xId, yId], [xId, yId]);
  const [left, right] = x.range() as [number, number];
  const [bottom, top] = y.range() as [number, number];
  const formatX = x.tickFormat(TICKS);
  const formatY = y.tickFormat(TICKS);

  return (
    <section className={styles.panel} aria-labelledby="scatter-heading">
      <header className={styles.header}>
        <h2 id="scatter-heading">How two properties trade off</h2>
        <button type="button" className={styles.tool} aria-label="Swap axes" onClick={onSwapAxes}>
          <SwapIcon />
        </button>
        <button
          type="button"
          className={styles.tool}
          data-role="enlarge"
          aria-label={enlarged ? 'Shrink chart' : 'Enlarge chart'}
          onClick={onToggleEnlarged}
        >
          {enlarged ? <ShrinkIcon /> : <EnlargeIcon />}
        </button>
      </header>
      <div className={styles.axisControl}>
        <PropertySelect
          model={model}
          label="Vertical"
          value={yId}
          onChange={(id) => onAxisChange('y', id)}
        />
      </div>

      <div ref={plotRef}>
        <DotPlot
          width={width}
          height={height}
          points={points}
          radius={RADIUS}
          linking={linking}
          detail={detail}
          letters
          label={`${yProperty.name} against ${xProperty.name} for each experiment`}
        >
          {excludedSpans(x, spec[xId]).map(([from, to]) => (
            <rect
              key={`x${from}`}
              className={styles.excluded}
              x={from}
              y={top}
              width={to - from}
              height={bottom - top}
            />
          ))}
          {excludedSpans(y, spec[yId]).map(([from, to]) => (
            <rect
              key={`y${from}`}
              className={styles.excluded}
              x={left}
              y={from}
              width={right - left}
              height={to - from}
            />
          ))}

          {y.ticks(TICKS).map((tick) => (
            <g key={tick} transform={`translate(0 ${y(tick)})`}>
              <line className={styles.grid} x1={left} x2={right} />
              <text className={styles.tick} x={left - 8} dy="0.32em" textAnchor="end">
                {formatY(tick)}
              </text>
            </g>
          ))}
          {x.ticks(TICKS).map((tick) => (
            <g key={tick} transform={`translate(${x(tick)} 0)`}>
              <line className={styles.grid} y1={top} y2={bottom} />
              <text className={styles.tick} y={bottom + 17} textAnchor="middle">
                {formatX(tick)}
              </text>
            </g>
          ))}
          <path className={styles.frame} d={`M${left} ${top}V${bottom}H${right}`} />
        </DotPlot>
      </div>

      <div
        className={styles.axisControl}
        data-align="center"
        style={{ paddingLeft: left, paddingRight: MARGIN.right }}
      >
        <PropertySelect
          model={model}
          label="Horizontal"
          value={xId}
          onChange={(id) => onAxisChange('x', id)}
        />
      </div>
    </section>
  );
});
