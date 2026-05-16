import { describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { userEvent } from '@testing-library/user-event';
import { fireEvent } from '@testing-library/dom';
import PlayButton from './PlayButton.svelte';

function setup(overrides: Partial<{ playing: boolean }> = {}) {
  const onpress = vi.fn();
  const onrelease = vi.fn();
  const result = render(PlayButton, {
    onpress,
    onrelease,
    playing: false,
    ...overrides,
  });
  return { onpress, onrelease, ...result };
}

describe('PlayButton', () => {
  test('renders a button labelled for hold-to-play', () => {
    setup();
    expect(screen.getByRole('button', { name: /play tone \(hold\)/i })).toBeInTheDocument();
  });

  test('pointerdown fires onpress; second pointerdown without release is ignored', async () => {
    const { onpress } = setup();
    const btn = screen.getByRole('button');
    await fireEvent.pointerDown(btn, { pointerId: 1 });
    await fireEvent.pointerDown(btn, { pointerId: 1 });
    expect(onpress).toHaveBeenCalledTimes(1);
  });

  test('pointerup fires onrelease only when a press is active', async () => {
    const { onpress, onrelease } = setup();
    const btn = screen.getByRole('button');
    await fireEvent.pointerUp(btn, { pointerId: 1 });
    expect(onrelease).not.toHaveBeenCalled();

    await fireEvent.pointerDown(btn, { pointerId: 1 });
    await fireEvent.pointerUp(btn, { pointerId: 1 });
    expect(onpress).toHaveBeenCalledTimes(1);
    expect(onrelease).toHaveBeenCalledTimes(1);

    await fireEvent.pointerUp(btn, { pointerId: 1 });
    expect(onrelease).toHaveBeenCalledTimes(1);
  });

  test('pointercancel fires onrelease', async () => {
    const { onrelease } = setup();
    const btn = screen.getByRole('button');
    await fireEvent.pointerDown(btn, { pointerId: 1 });
    await fireEvent.pointerCancel(btn, { pointerId: 1 });
    expect(onrelease).toHaveBeenCalledTimes(1);
  });

  test('spacebar keydown fires onpress; keyup fires onrelease', async () => {
    const user = userEvent.setup();
    const { onpress, onrelease } = setup();
    const btn = screen.getByRole('button');
    btn.focus();

    await user.keyboard('[Space>]');
    expect(onpress).toHaveBeenCalledTimes(1);

    await user.keyboard('[/Space]');
    expect(onrelease).toHaveBeenCalledTimes(1);
  });

  test('held spacebar does not retrigger onpress', async () => {
    const { onpress } = setup();
    const btn = screen.getByRole('button');
    btn.focus();

    await fireEvent.keyDown(btn, { key: ' ' });
    await fireEvent.keyDown(btn, { key: ' ' });
    await fireEvent.keyDown(btn, { key: ' ' });
    expect(onpress).toHaveBeenCalledTimes(1);
  });

  test('playing prop adds the playing class', () => {
    setup({ playing: true });
    const btn = screen.getByRole('button');
    expect(btn).toHaveClass('playing');
  });

  test('playing=false does not have the playing class', () => {
    setup({ playing: false });
    const btn = screen.getByRole('button');
    expect(btn).not.toHaveClass('playing');
  });
});
