<script lang="ts">
  import { tick } from 'svelte';
  import { SegmentedDateInput } from '../segmented-date/index.js';
  import { getUiMessages, type UiLanguage } from '../i18n.js';
  import { monthDays, normalizeDate, shiftDate, shiftMonth } from './state.js';
  import { labels } from './labels.js';

  let { value = $bindable(), language, label }: { value: string; language: UiLanguage; label: string } = $props();
  const copy = $derived(labels[language]);
  const messages = $derived(getUiMessages(language).dateRange);
  const weekday = $derived(new Intl.DateTimeFormat(language.replace('_', '-'), { weekday: 'short', timeZone: 'UTC' }));
  // svelte-ignore state_referenced_locally
  let month = $state(value.slice(0, 7));
  const grid = $derived(monthDays(month));
  const selected = $derived(normalizeDate(value));
  const active = $derived(selected?.startsWith(month) ? selected : `${month}-01`);
  let days: HTMLDivElement;

  function select(date: string) {
    value = date;
    month = date.slice(0, 7);
  }

  async function navigate(event: KeyboardEvent, date: string) {
    const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!delta[event.key]) return;
    event.preventDefault();
    const next = shiftDate(date, delta[event.key]);
    if (!normalizeDate(next)) return;
    select(next);
    await tick();
    days.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
  }
</script>

<SegmentedDateInput name="" ariaLabel={label} bind:value
  yearLabel={messages.quickYearLabel} monthLabel={messages.quickMonthLabel} dayLabel={copy.day}
  onvalueinput={(raw) => {
    const iso = normalizeDate(raw);
    if (iso) month = iso.slice(0, 7);
  }}
/>
<div class="month">
  <button type="button" aria-label={copy.previous} disabled={month === '0001-01'} onclick={() => month = shiftMonth(month, -1)}>‹</button>
  <strong aria-live="polite">{messages.monthLabels[Number(month.slice(5)) - 1]} {month.slice(0, 4)}</strong>
  <button type="button" aria-label={copy.next} disabled={month === '9999-12'} onclick={() => month = shiftMonth(month, 1)}>›</button>
</div>
<div class="days" bind:this={days}>
  {#each Array(7) as _, index}
    <span>{weekday.format(Date.UTC(2023, 0, 1 + index))}</span>
  {/each}
  {#each Array(grid.count) as _, index}
    {@const date = `${month}-${String(index + 1).padStart(2, '0')}`}
    <button type="button" aria-label={date} aria-pressed={selected === date}
      style:grid-column-start={index === 0 ? grid.offset + 1 : undefined}
      tabindex={date === active ? 0 : -1} onkeydown={(event) => navigate(event, date)}
      onclick={() => select(date)}>{index + 1}</button>
  {/each}
</div>

<style>
  .month { display: flex; align-items: center; justify-content: space-between; margin-block: .55rem; }
  .month button { font-size: 1.4rem; }
  .days { display: grid; grid-template-columns: repeat(7, 1fr); gap: .125rem; }
  span { text-align: center; font-size: .8rem; color: var(--suu-color-muted); padding-bottom: .375rem; }
  button { background: transparent; border: 0; font: inherit; color: inherit; height: 2rem; min-width: 2rem; border-radius: var(--suu-radius-sm); cursor: pointer; }
  button:hover { background: var(--suu-color-bg); }
  button[aria-pressed="true"] { background: var(--suu-color-accent); color: var(--suu-color-accent-text); }
  button:disabled { opacity: .45; cursor: default; }
</style>
