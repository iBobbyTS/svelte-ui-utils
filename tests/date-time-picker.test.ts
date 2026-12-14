import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { expect, it, vi } from 'vitest';
import { DateTimePicker } from '../src/lib/date-time-picker/index.js';
import { monthDays, normalizeValue, shiftDate, shiftMonth } from '../src/lib/date-time-picker/state.js';

it('normalizes civil dates without converting a DST gap into another time', () => {
  expect(normalizeValue('２０２４/２/２９ 2:05', 'datetime', 'minute')).toBe('2024-02-29T02:05');
  expect(normalizeValue('2026-03-08T02:30', 'datetime', 'minute')).toBe('2026-03-08T02:30');
  expect(normalizeValue('2025-02-29', 'date', 'minute')).toBeNull();
  expect(normalizeValue('2024-04-31', 'date', 'minute')).toBeNull();
  expect(normalizeValue('23:59:59', 'time', 'second')).toBe('23:59:59');
  for (const invalid of ['24:00', '09:60', '11:15:38', '12:']) {
    expect(normalizeValue(invalid, 'time', 'minute')).toBeNull();
  }
});

it('computes leap months, weekdays and year boundaries in calendar space', () => {
  expect(monthDays('2024-02')).toEqual({ offset: 4, count: 29 });
  expect(monthDays('1900-02').count).toBe(28);
  expect(shiftMonth('2024-12', 1)).toBe('2025-01');
  expect(shiftDate('2025-01-01', -1)).toBe('2024-12-31');
});

it('keeps invalid input local and synchronizes a corrected date', async () => {
  const onchange = vi.fn();
  render(DateTimePicker, { ariaLabel: 'Start', mode: 'date', value: '2025-02-01', onchange });
  const input = screen.getByRole('textbox');
  await fireEvent.change(input, { target: { value: '2025-02-29' } });
  expect(screen.getByRole('alert')).toBeVisible();
  expect(onchange).not.toHaveBeenCalled();
  await fireEvent.change(input, { target: { value: '2024/2/29' } });
  expect(onchange).toHaveBeenCalledWith('2024-02-29');
  expect(input).toHaveValue('2024-02-29');
});

it('separates date and time with a space without changing the submitted value', async () => {
  const onchange = vi.fn();
  const { container } = render(DateTimePicker, { ariaLabel: 'Start', name: 'start', value: '2026-12-05T10:18', onchange });
  const field = screen.getByRole('textbox');
  expect(field).toHaveValue('2026-12-05 10:18');
  expect(field).toHaveAttribute('placeholder', 'YYYY-MM-DD HH:mm');
  await fireEvent.change(field, { target: { value: '2026-12-05 11:19' } });
  expect(onchange).toHaveBeenCalledWith('2026-12-05T11:19');
  expect(container.querySelector('input[name=start]')).toHaveValue('2026-12-05T11:19');
  expect(field).toHaveValue('2026-12-05 11:19');
});

it('defaults to defocus and never schedules a delayed change', async () => {
  vi.useFakeTimers();
  try {
    const onchange = vi.fn();
    render(DateTimePicker, { ariaLabel: 'Start', onchange });
    const input = screen.getByRole('textbox');
    await fireEvent.input(input, { target: { value: '2026-12-05 10:18' } });
    await vi.advanceTimersByTimeAsync(1000);
    expect(onchange).not.toHaveBeenCalled();
    await fireEvent.change(input);
    expect(onchange).toHaveBeenCalledWith('2026-12-05T10:18');
  } finally { vi.useRealTimers(); }
});

it('debounces from the final edit, without flushing on change or Enter', async () => {
  vi.useFakeTimers();
  try {
    const onchange = vi.fn();
    const { unmount } = render(DateTimePicker, { ariaLabel: 'Start', commitMode: { debounce: 300 }, onchange });
    const input = screen.getByRole('textbox');
    const type = (value: string) => fireEvent.input(input, { target: { value } });
    await type('2026-12-05 10:18');
    await vi.advanceTimersByTimeAsync(200);
    await type('2026-12-05 10:19');
    await fireEvent.change(input);
    await fireEvent.keyDown(input, { key: 'Enter' });
    await vi.advanceTimersByTimeAsync(299);
    expect(onchange).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onchange).toHaveBeenCalledWith('2026-12-05T10:19');
    await type('2026-12-05 10:');
    await vi.advanceTimersByTimeAsync(300);
    await type('2026-12-05 10:20');
    await fireEvent.keyDown(input, { key: 'Escape' });
    await vi.advanceTimersByTimeAsync(300);
    await type('2026-12-05 10:21');
    unmount();
    await vi.advanceTimersByTimeAsync(300);
    expect(onchange).toHaveBeenCalledTimes(1);
  } finally { vi.useRealTimers(); }
});

it.each([
  ['date', 'minute', '2026-1-05', '2026-01-05', '2026-12-05'],
  ['time', 'second', '10:18:1', '10:18:01', '10:18:12'],
  ['datetime', 'minute', '2026-12-05 10:1', '2026-12-05T10:01', '2026-12-05 10:12']
] as const)('keeps a partial %s field unchanged between slow keystrokes', async (mode, precision, partial, first, complete) => {
  vi.useFakeTimers();
  try {
    const onchange = vi.fn();
    render(DateTimePicker, { ariaLabel: 'Start', mode, precision, commitMode: { debounce: 300 }, onchange });
    const input = screen.getByRole('textbox');
    await fireEvent.input(input, { target: { value: partial } });
    await vi.advanceTimersByTimeAsync(800);
    expect(input).toHaveValue(partial);
    expect(onchange).toHaveBeenCalledExactlyOnceWith(first);
    await fireEvent.input(input, { target: { value: complete } });
    await vi.advanceTimersByTimeAsync(299);
    expect(onchange).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(onchange).toHaveBeenCalledTimes(2);
    expect(onchange).toHaveBeenLastCalledWith(complete.replace(' ', 'T'));
    expect(input).toHaveValue(complete);
  } finally { vi.useRealTimers(); }
});

function setupDialog() {
  const dialog = document.querySelector('dialog')!;
  // jsdom lacks the top-layer methods. Browser tests cover focus and dismissal.
  dialog.showModal = () => dialog.setAttribute('open', '');
  dialog.close = () => { dialog.removeAttribute('open'); dialog.dispatchEvent(new Event('close')); };
  return within(dialog);
}

it('uses segmented date paste, navigates months and discards a cancelled draft', async () => {
  const onchange = vi.fn();
  render(DateTimePicker, { ariaLabel: 'Start', mode: 'date', value: '2024-01-31', onchange });
  const panel = setupDialog();
  const open = screen.getByRole('button', { name: 'Choose Start' });
  await fireEvent.click(open);
  await fireEvent.click(panel.getByLabelText('Next month'));
  await fireEvent.click(panel.getByLabelText('2024-02-29'));
  await fireEvent.click(panel.getByText('Cancel'));
  expect(onchange).not.toHaveBeenCalled();
  await fireEvent.click(open);
  expect(panel.getByLabelText('Day')).toHaveValue('31');
  await fireEvent.paste(panel.getByLabelText('Year'), { clipboardData: { getData: () => '２０００/２/２９' } });
  expect(panel.getByLabelText('2000-02-29')).toHaveAttribute('aria-pressed', 'true');
  await fireEvent.click(panel.getByText('Apply'));
  expect(onchange).toHaveBeenCalledWith('2000-02-29');
});

it('edits seconds without a calendar and rejects incomplete fields', async () => {
  const onchange = vi.fn();
  render(DateTimePicker, { mode: 'time', precision: 'second', ariaLabel: 'Time', value: '23:59:59', onchange });
  const panel = setupDialog();
  await fireEvent.click(screen.getByLabelText('Choose Time'));
  expect(panel.queryByLabelText('Year')).toBeNull();
  await fireEvent.keyDown(panel.getByLabelText('Second'), { key: 'ArrowUp' });
  await fireEvent.input(panel.getByLabelText('Minute'), { target: { value: '' } });
  expect(panel.getByText('Apply')).toBeDisabled();
  await fireEvent.input(panel.getByLabelText('Minute'), { target: { value: '５' } });
  await fireEvent.click(panel.getByText('Apply'));
  expect(onchange).toHaveBeenCalledWith('23:05:00');
});
