<script lang="ts">
  import type { GameState } from '../game/types';

  interface Props {
    player: GameState['player'];
  }
  let { player }: Props = $props();

  const stats = $derived([
    { icon: 'health', label: 'Health', value: player.health, max: player.maxHealth },
    { icon: 'gold', label: 'Gold', value: player.gold },
    { icon: 'stamina', label: 'Stamina', value: player.stamina },
    { icon: 'might', label: 'Attack', value: player.might },
    { icon: 'shield', label: 'Shield', value: player.shield },
  ]);
</script>

<ul class="stats">
  {#each stats as { icon, label, value, max } (icon)}
    <li title={label}>
      <strong>{value}</strong>
      <!-- One pictogram per point, and a grey one for each point lost. At zero one grey one stays, so the number still has a label. -->
      <span class="row">
        {#each { length: Math.max(1, value, max ?? 0) }, i}
          <span class={['slot', { lost: i >= value }]}><img src="/art/ui/{icon}.webp" alt={i === 0 ? label : ''} /></span>
        {/each}
      </span>
    </li>
  {/each}
</ul>

<style>
  /* One row per stat: the numbers stand in a column, the pictograms run to the right like bars. */
  .stats {
    --icon: 38px;
    display: grid;
    gap: 0.15rem;
    min-width: 0;
    margin: 0;
    padding: 0.6rem 0.9rem;
    list-style: none;
    color: var(--ink);
    background-color: var(--paper);
    background-image: var(--grain);
    border: 2px solid var(--ink);
    box-shadow: inset 0 0 0 3px var(--paper), inset 0 0 0 4px var(--lantern), 3px 3px 0 var(--ink-deep);
  }
  li {
    display: grid;
    grid-template-columns: minmax(2.6rem, max-content) minmax(0, 1fr);
    align-items: center;
  }
  .row {
    display: flex;
    min-width: 0;
  }
  /* Pictograms stack with a 7px overlap. Slots can shrink further but the images do not, so a long row stacks tighter instead of overflowing. */
  .slot {
    flex: 0 1 calc(var(--icon) - 7px);
    min-width: 0;
  }
  .slot:last-child {
    flex: 0 0 var(--icon);
  }
  img {
    display: block;
    width: var(--icon);
    max-width: none;
    height: var(--icon);
  }
  /* Pale but opaque: a see-through one would show the edge of its neighbour. */
  .lost {
    filter: grayscale(1) contrast(0.4) brightness(1.55) sepia(0.2);
  }
  strong {
    font-size: 1.6rem;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  @media (max-width: 860px) {
    .stats {
      --icon: 28px;
      padding: 0.5rem 0.7rem;
    }
    li {
      grid-template-columns: minmax(1.9rem, max-content) minmax(0, 1fr);
    }
    strong {
      font-size: 1.15rem;
    }
  }
</style>
