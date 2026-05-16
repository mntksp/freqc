import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import WaveformPicker from './WaveformPicker.svelte';
import type { Waveform } from '../lib/audio';

function setup(
  overrides: Partial<{ value: Waveform; disabled: boolean }> = {},
) {
  const onchange = vi.fn();
  const result = render(WaveformPicker, {
    value: 'sine',
    onchange,
    disabled: false,
    ...overrides,
  });
  return { onchange, ...result };
}

describe('WaveformPicker', () => {
  test('renders all four waveform options', () => {
    setup();
    for (const label of ['Sine', 'Square', 'Saw', 'Triangle']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
  });

  test('active option has aria-pressed=true', () => {
    setup({ value: 'square' });
    expect(screen.getByRole('button', { name: 'Square' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Sine' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  test('clicking an option fires onchange with the corresponding waveform', async () => {
    const user = userEvent.setup();
    const { onchange } = setup({ value: 'sine' });
    await user.click(screen.getByRole('button', { name: 'Saw' }));
    expect(onchange).toHaveBeenCalledWith('sawtooth');
  });

  test('each waveform maps to the correct onchange value', async () => {
    const user = userEvent.setup();
    const cases: Array<[string, Waveform]> = [
      ['Sine', 'sine'],
      ['Square', 'square'],
      ['Saw', 'sawtooth'],
      ['Triangle', 'triangle'],
    ];
    for (const [label, expected] of cases) {
      const { onchange, unmount } = setup({ value: 'sine' });
      await user.click(screen.getByRole('button', { name: label }));
      expect(onchange).toHaveBeenCalledWith(expected);
      unmount();
    }
  });

  test('disabled=true disables every button', () => {
    setup({ disabled: true });
    for (const label of ['Sine', 'Square', 'Saw', 'Triangle']) {
      expect(screen.getByRole('button', { name: label })).toBeDisabled();
    }
  });
});
