<script lang="ts">
  import { timeLimits, type TimePrecision } from './state.js';
  let { parts = $bindable(), precision, labels }: { parts: string[]; precision: TimePrecision; labels: string[] } = $props();

  function step(index: number, limit: number, delta: number) {
    parts[index] = String((Number(parts[index]) + delta + limit) % limit).padStart(2, '0');
  }
</script>

<div class="time">
  {#each timeLimits(precision) as limit, index}
    <div class="unit">
      <span>{labels[index]}</span>
      <button type="button" aria-label={`${labels[index]} +`} onclick={() => step(index, limit, 1)}>+</button>
      <input aria-label={labels[index]} inputmode="numeric" autocomplete="off" maxlength="2" value={parts[index]}
        oninput={(event) => {
          parts[index] = event.currentTarget.value = event.currentTarget.value.normalize('NFKC').replace(/\D/g, '');
        }}
        onblur={() => { if (parts[index]) parts[index] = parts[index].padStart(2, '0'); }}
        onkeydown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
          event.preventDefault();
          step(index, limit, event.key === 'ArrowUp' ? 1 : -1);
        }}
      />
      <button type="button" aria-label={`${labels[index]} −`} onclick={() => step(index, limit, -1)}>−</button>
    </div>
  {/each}
</div>

<style>
  .time { display: flex; gap: .5rem; justify-content: center; }
  .unit { display: grid; gap: .25rem; text-align: center; }
  span { font-size: .8rem; color: var(--suu-color-muted); }
  input, button { font: inherit; color: inherit; width: 3.6rem; text-align: center; border-radius: var(--suu-radius-sm); }
  input { box-sizing: border-box; font-size: 1.25rem; padding: .5rem 0; background: var(--suu-color-bg); border: 1px solid var(--suu-color-border); }
  button { background: transparent; border: 0; height: 2rem; cursor: pointer; }
  button:hover { background: var(--suu-color-bg); }
</style>
