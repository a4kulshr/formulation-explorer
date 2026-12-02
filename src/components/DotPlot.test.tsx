import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DotPlot } from './DotPlot';
import { countHidden, nearestRow, type Linking, type Point } from './linking';

const points: (Point | null)[] = [{ x: 20, y: 20 }, { x: 60, y: 20 }, null, { x: 60, y: 20 }];

function setup(overrides: Partial<Linking> = {}) {
  const linking: Linking = {
    marks: ['match', 'out', 'out', 'match'],
    tags: new Map(),
    hoveredRow: null,
    onHover: vi.fn(),
    onToggle: vi.fn(),
    ...overrides,
  };
  const { container } = render(
    <DotPlot
      width={100}
      height={40}
      points={points}
      radius={4}
      linking={linking}
      detail={['output:x']}
      label="Test plot"
    />,
  );
  // jsdom lays nothing out, so the plot's box sits at the viewport origin.
  return { linking, svg: container.querySelector('svg')! };
}

describe('DotPlot', () => {
  it('draws one dot per experiment that has a position', () => {
    const { svg } = setup();
    expect(svg.querySelectorAll('circle')).toHaveLength(3);
    expect(svg.querySelectorAll('circle[data-mark="match"]')).toHaveLength(2);
  });

  it('selects the dot nearest the click, without needing a direct hit', () => {
    const { linking, svg } = setup();
    fireEvent.click(svg, { clientX: 26, clientY: 24 });
    expect(linking.onToggle).toHaveBeenCalledWith(0);
  });

  it('ignores a click in empty space', () => {
    const { linking, svg } = setup();
    fireEvent.click(svg, { clientX: 40, clientY: 20 });
    expect(linking.onToggle).not.toHaveBeenCalled();
  });

  it('picks the dot drawn on top when two share a position, and says one is hidden', () => {
    const { linking, svg } = setup();
    fireEvent.pointerMove(svg, { clientX: 60, clientY: 20 });
    // Row 3 matches, so it is painted after (above) row 1.
    expect(linking.onHover).toHaveBeenCalledWith(expect.objectContaining({ row: 3, hidden: 1 }));
  });

  it('marks a picked experiment and the hovered one', () => {
    const { svg } = setup({ tags: new Map([[0, 1]]), hoveredRow: 1 });
    expect(svg.querySelectorAll('circle[data-tagged]')).toHaveLength(1);
    expect(svg.querySelectorAll('circle[data-hovered]')).toHaveLength(1);
  });
});

describe('hit testing', () => {
  it('finds nothing beyond its reach', () => {
    expect(nearestRow(points, [0, 1, 3], 20, 40, 10)).toBeNull();
  });

  it('counts only points on the same pixel as hidden', () => {
    expect(countHidden(points, 1)).toBe(1);
    expect(countHidden(points, 0)).toBe(0);
    expect(countHidden(points, 2)).toBe(0);
  });
});
