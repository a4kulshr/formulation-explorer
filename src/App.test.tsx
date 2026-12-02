import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { dataset, model } from './test/fixtures';

const column = (name: string) => dataset.outputs.find((p) => p.name === name)!.values;
const headline = () => screen.getByRole('heading', { level: 2, name: /experiments?\b.*target/i });

async function type(label: string, text: string) {
  const user = userEvent.setup();
  const input = screen.getByRole('textbox', { name: label });
  await user.clear(input);
  await user.type(input, `${text}{Enter}`);
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('App', () => {
  it('starts with every experiment and no targets', () => {
    render(<App model={model} />);
    expect(headline()).toHaveTextContent('25 experiments, no targets set yet');
    expect(screen.getAllByRole('checkbox')).toHaveLength(25);
    expect(screen.getAllByRole('button', { name: /^Compare EXP/ })).toHaveLength(25);
  });

  it('narrows the matches as a target is typed', async () => {
    render(<App model={model} />);
    await type('Minimum Tensile Strength', '14');
    const expected = column('Tensile Strength').filter((value) => value >= 14).length;
    expect(headline()).toHaveTextContent(`${expected} of 25 experiments meet your target`);
  });

  it('ignores a value that is not a number', async () => {
    render(<App model={model} />);
    await type('Minimum Tensile Strength', 'strong');
    expect(headline()).toHaveTextContent('no targets set yet');
    expect(screen.getByRole('textbox', { name: 'Minimum Tensile Strength' })).toHaveValue('6.8');
  });

  it('does not guess at a comma used as a decimal point', async () => {
    render(<App model={model} />);
    await type('Maximum Cure Time', '3,5');
    expect(headline()).toHaveTextContent('no targets set yet');
  });

  it('keeps the minimum at or below the maximum', async () => {
    render(<App model={model} />);
    await type('Maximum Cure Time', '3.2');
    await type('Minimum Cure Time', '3.9');
    expect(screen.getByRole('textbox', { name: 'Minimum Cure Time' })).toHaveValue('3.20');
  });

  it('moves a target from the keyboard', async () => {
    const user = userEvent.setup();
    render(<App model={model} />);
    screen.getByRole('slider', { name: 'Minimum Elongation' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(headline()).not.toHaveTextContent('no targets set yet');
  });

  it('offers a working way out when nothing matches', async () => {
    const user = userEvent.setup();
    render(<App model={model} />);
    await type('Minimum Tensile Strength', '14');
    await type('Maximum Compression Set', '50');
    expect(headline()).toHaveTextContent('No experiment meets both targets');

    const [smallestChange] = screen.getAllByRole('button', { name: /^(Lower|Raise) the /i });
    await user.click(smallestChange!);
    expect(headline()).toHaveTextContent(/^\d+ of 25 experiments? meets? both of your targets$/);
  });

  it('says so when no single change can help', async () => {
    render(<App model={model} />);
    await type('Minimum Tensile Strength', '15.4');
    await type('Maximum Compression Set', '43');
    await type('Minimum Viscosity', '3500');
    expect(headline()).toHaveTextContent('No experiment meets all 3 targets');
    expect(screen.getByText(/Changing one target will not be enough/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^(Lower|Raise) the /i })).not.toBeInTheDocument();
  });

  it('puts a picked experiment into the comparison and the URL', async () => {
    const user = userEvent.setup();
    render(<App model={model} />);
    const [first] = screen.getAllByRole('checkbox');
    await user.click(first!);
    expect(first).toBeChecked();

    const recipe = screen.getByRole('region', { name: 'What went into each experiment' });
    const polymer1 = within(recipe).getByRole('row', { name: /^Polymer 1/ });
    // Once in the grid cell for that experiment, once in the picked-amounts column.
    expect(within(polymer1).getAllByText('11.2')).toHaveLength(2);

    await waitFor(() => expect(window.location.search).toContain('pick.A=20170102_EXP_56'));
    await user.click(within(recipe).getByRole('button', { name: /^Remove A/ }));
    expect(first).not.toBeChecked();
  });

  it('swaps the chart axes', async () => {
    const user = userEvent.setup();
    render(<App model={model} />);
    await user.click(screen.getByRole('button', { name: 'Swap axes' }));
    await waitFor(() =>
      expect(new URLSearchParams(window.location.search).get('x')).toBe('output:Cure Time'),
    );
    expect(new URLSearchParams(window.location.search).get('y')).toBe('output:Viscosity');
  });

  it('enlarges and shrinks the chart', async () => {
    const user = userEvent.setup();
    render(<App model={model} />);
    await user.click(screen.getByRole('button', { name: 'Enlarge chart' }));
    await user.click(screen.getByRole('button', { name: 'Shrink chart' }));
    expect(screen.getByRole('button', { name: 'Enlarge chart' })).toBeInTheDocument();
  });

  it('restores a shared link', () => {
    window.history.replaceState(null, '', '/?max.Compression+Set=55&pick.B=20170105_EXP_92');
    render(<App model={model} />);
    const expected = column('Compression Set').filter((value) => value <= 55).length;
    expect(headline()).toHaveTextContent(`${expected} of 25 experiments meet your target`);
    expect(screen.getByRole('checkbox', { name: /EXP 92/ })).toBeChecked();
  });

  it('sorts the table by a property', async () => {
    const user = userEvent.setup();
    render(<App model={model} />);
    await user.click(screen.getByRole('button', { name: 'Viscosity' }));
    const table = screen.getByRole('region', { name: /All 25 experiments/ });
    const firstRow = within(table).getAllByRole('row')[1]!;
    const lowest = Math.min(...column('Viscosity'));
    expect(firstRow).toHaveTextContent(
      lowest.toLocaleString('en-US', { minimumFractionDigits: 1 }),
    );
  });
});
