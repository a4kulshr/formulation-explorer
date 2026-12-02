/**
 * One-dimensional beeswarm: the row each mark needs so none closer than `spacing` share a row.
 * Row 0 is the baseline; non-finite positions get row -1 for the caller to skip.
 */
export function dodge(positions: readonly number[], spacing: number): number[] {
  const rows = new Array<number>(positions.length).fill(-1);
  const lastInRow: number[] = [];

  const order = positions
    .map((position, index) => ({ position, index }))
    .filter(({ position }) => Number.isFinite(position))
    .sort((a, b) => a.position - b.position);

  for (const { position, index } of order) {
    // Visiting left to right means only the right-most mark of each row can collide.
    let row = lastInRow.findIndex((last) => position - last >= spacing);
    if (row === -1) row = lastInRow.length;
    lastInRow[row] = position;
    rows[index] = row;
  }
  return rows;
}
