<svelte:options runes={false} />

<script lang="ts">
  import FilterControl from './FilterControl.svelte';
  import type { UiLanguage } from '../i18n.js';
  import type { FilterTableRow } from './types.js';

  export let rows: FilterTableRow[] = [];
  export let language: UiLanguage = 'en_us';
  export let bordered = true;
  export let columns: 1 | 2 = 1;
</script>

<div class="suu-filter-table" class:suu-filter-table--two-columns={columns === 2}>
  <table class:suu-filter-table__filters--borderless={!bordered} class="suu-filter-table__filters">
    <tbody>
      {#each rows as row (row.key)}
        <tr>
          <th scope="row">{row.title}</th>
          <td>
            <FilterControl control={row.filter} {language} />
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>
