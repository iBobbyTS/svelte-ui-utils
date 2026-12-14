<script lang="ts">
  import { tick } from 'svelte';
  import { getUiMessages, type UiLanguage } from '../i18n.js';
  import { formatDate } from '../data-table/date-range.js';
  import CalendarEditor from './CalendarEditor.svelte';
  import TimeEditor from './TimeEditor.svelte';
  import { labels } from './labels.js';
  import { normalizeValue, type PickerCommitMode, type PickerMode, type TimePrecision } from './state.js';

  interface Props {
    id?: string;
    ariaLabel: string;
    name?: string;
    value?: string;
    mode?: PickerMode;
    commitMode?: PickerCommitMode;
    precision?: TimePrecision;
    language?: UiLanguage;
    disabled?: boolean;
    required?: boolean;
    onchange?: (value: string) => void;
  }

  let {
    id, ariaLabel, name, value = $bindable(''), mode = 'datetime', precision = 'minute',
    commitMode = 'defocus', language = 'en_us', disabled = false, required = false, onchange
  }: Props = $props();

  const titleId = $props.id();
  let dialog: HTMLDialogElement;
  let input: HTMLInputElement;
  let date = $state('');
  let parts = $state<string[]>([]);
  let editing = $state(false);
  let invalid = $state(false);
  // Keep the edit separate from the canonical value echoed back by the parent.
  let edit = $state<{ raw: string; base: string } | null>(null);
  const text = $derived(edit?.base === value ? edit.raw : value);
  const copy = $derived(labels[language]);
  const messages = $derived(getUiMessages(language));
  const hasDate = $derived(mode !== 'time');
  const hasTime = $derived(mode !== 'date');
  const pattern = $derived(join('YYYY-MM-DD', precision === 'second' ? 'HH:mm:ss' : 'HH:mm'));
  const draft = $derived(normalizeValue(join(date, parts.join(':')), mode, precision));

  function join(day: string, time: string) {
    return [hasDate && day, hasTime && time].filter(Boolean).join(' ');
  }

  $effect(() => {
    if (!edit) return;
    if (edit.base !== value || disabled) {
      edit = null;
      return;
    }
    if (commitMode === 'defocus' || editing) return;
    const raw = edit.raw;
    if (normalizeValue(raw, mode, precision) === value) return;
    const timer = setTimeout(() => commit(raw, true), commitMode.debounce);
    return () => clearTimeout(timer);
  });

  function commit(raw: string, preserveText = false) {
    const next = normalizeValue(raw, mode, precision);
    invalid = next === null || (required && next === '');
    input.setCustomValidity(invalid ? `${copy.invalid}: ${pattern}` : '');
    if (invalid || next === null) return;
    edit = preserveText ? { raw, base: next } : null;
    if (value === next) return;
    value = next;
    onchange?.(next);
  }

  async function open() {
    const current = normalizeValue(text, mode, precision) || value;
    date = current.slice(0, 10) || formatDate(new Date());
    const time = current.split('T').pop();
    parts = (time || (precision === 'second' ? '00:00:00' : '00:00')).split(':');
    edit = null;
    editing = true;
    await tick();
    if (dialog?.isConnected) dialog.showModal();
  }

  function apply(next: string) {
    if (disabled) return;
    dialog.close();
    commit(next);
  }
</script>

<div class="suu-date-time-picker" class:invalid>
  {#if name}<input type="hidden" {name} {value} {disabled} />{/if}
  <input bind:this={input} {id} {disabled} {required} aria-label={ariaLabel} aria-invalid={invalid}
    value={text.replace('T', ' ')} placeholder={pattern} autocomplete="off" spellcheck="false"
    oninput={(event) => { edit = { raw: event.currentTarget.value, base: value }; invalid = false; input.setCustomValidity(''); }}
    onchange={(event) => { if (commitMode === 'defocus') commit(event.currentTarget.value); }}
    onkeydown={(event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (commitMode === 'defocus') commit(event.currentTarget.value);
      }
      if (event.key === 'Escape') { edit = null; invalid = false; input.setCustomValidity(''); }
      if (event.key === 'ArrowDown' && event.altKey) { event.preventDefault(); open(); }
    }}
  />
  <button type="button" {disabled} aria-haspopup="dialog" aria-label={`${copy.open} ${ariaLabel}`} onclick={open}>
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
      {#if hasDate}
        <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 10h18"/>
      {:else}
        <circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>
      {/if}
    </svg>
  </button>
  {#if invalid}<small role="alert">{copy.invalid}: {pattern}</small>{/if}
  <dialog bind:this={dialog} aria-labelledby={titleId} onclose={() => editing = false}>
    {#if editing}
      <header id={titleId}>{ariaLabel}</header>
      <div class="editors">
        {#if hasDate}
          <div class="calendar"><CalendarEditor bind:value={date} {language} label={ariaLabel} /></div>
        {/if}
        {#if hasTime}
          <TimeEditor bind:parts {precision} labels={copy.time} />
        {/if}
      </div>
      <footer>
        {#if !required}<button class="clear" type="button" onclick={() => apply('')}>{messages.dropdownSearch.clearLabel}</button>{/if}
        <button type="button" onclick={() => dialog.close()}>{copy.cancel}</button>
        <button type="button" class="apply" disabled={!draft || disabled} onclick={() => draft && apply(draft)}>{copy.apply}</button>
      </footer>
    {/if}
  </dialog>
</div>

<style>
  .suu-date-time-picker { display: inline-grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; border: 1px solid var(--suu-color-border); border-radius: var(--suu-radius); background: var(--suu-color-bg); color: var(--suu-color-text); font-variant-numeric: tabular-nums; }
  .suu-date-time-picker:focus-within { border-color: var(--suu-color-accent); }
  .suu-date-time-picker > input:focus { outline: none; }
  .suu-date-time-picker:has(> input:focus-visible) {
    box-shadow: 0 0 0 1px var(--suu-color-accent);
  }
  @media (forced-colors: active) {
    .suu-date-time-picker:has(> input:focus-visible) { outline: 2px solid Highlight; }
  }
  .invalid { border-color: var(--suu-color-error); }
  small { grid-column: 1 / -1; color: var(--suu-color-error); padding: .25rem; }
  input, button { font: inherit; background: transparent; color: inherit; border: 0; min-height: 2.3rem; padding: .4rem .55rem; }
  input { min-width: 0; width: 100%; box-sizing: border-box; }
  button { cursor: pointer; display: inline-grid; place-items: center; border-radius: var(--suu-radius-inner); }
  button:hover { color: var(--suu-color-accent); }
  :disabled { opacity: .55; cursor: default; }
  dialog { box-sizing: border-box; inset: 0; margin: auto; padding: 1rem; width: max-content; max-width: calc(100vw - 1rem); max-height: calc(100dvh - 1rem); overflow: auto; font: 400 .9375rem/1.35 system-ui, sans-serif; color: var(--suu-color-text); background: var(--suu-color-surface); border: 1px solid var(--suu-color-border); border-radius: var(--suu-radius-lg); box-shadow: var(--suu-shadow-overlay); }
  dialog::backdrop { background: rgb(0 0 0 / 45%); }
  header { font-weight: 600; margin-bottom: .875rem; }
  .editors { display: flex; align-items: center; justify-content: center; gap: 1rem; flex-wrap: wrap; }
  .calendar { width: min(18rem, 100vw - 3.25rem); }
  footer { display: flex; justify-content: flex-end; gap: .5rem; padding-top: .75rem; border-top: 1px solid var(--suu-color-border); margin-top: .75rem; }
  .clear { margin-right: auto; }
  button.apply { color: var(--suu-color-accent-text); background: var(--suu-color-accent); padding-inline: 1rem; }
</style>
