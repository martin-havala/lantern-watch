<script lang="ts">
  import { CARDS } from '../game/content/cards';
  import type { Effect } from '../game/types';

  interface Props {
    id: string;
  }
  let { id }: Props = $props();

  const card = $derived(CARDS[id]);

  const PICTOGRAM: Partial<Record<Effect['kind'], string>> = {
    heal: 'health',
    harm: 'health',
    stamina: 'stamina',
    might: 'might',
    baseMight: 'might',
    mightPerRecruit: 'might',
    mightPerPlayed: 'might',
    shield: 'shield',
    gold: 'gold',
  };
  /** Stat changes as pictogram and amount: "?" marks a gamble, "×" a gain per card. Effects without a pictogram are only in the card text. */
  function pictograms(effects: Effect[], mark = ''): { icon: string; amount: string }[] {
    return effects.flatMap((e) => {
      if (e.kind === 'chance') return pictograms([...e.then, ...(e.otherwise ?? [])], '?');
      if (e.kind === 'blast') return [{ icon: 'might', amount: `${e.n} · ${e.splash}` }];
      const icon = PICTOGRAM[e.kind];
      if (!icon || !('n' in e)) return [];
      const per = e.kind === 'mightPerRecruit' || e.kind === 'mightPerPlayed' ? '×' : '';
      return [{ icon, amount: `${e.kind === 'harm' || e.n < 0 ? '−' : '+'}${Math.abs(e.n)}${per}${mark}` }];
    });
  }
</script>

<!-- Fills its parent, which sets the size through --card-width. -->
<span class="face">
  <img class="picture" src="/art/cards/{card.id}.webp" alt="" />
  <span class="name">{card.name}</span>
  <span class="type">{card.type}</span>
  <!-- Hidden from screen readers: the card text says the same in words. -->
  <span class="pictograms" aria-hidden="true">
    {#each pictograms(card.effects) as { icon, amount }, j (j)}
      <span class="pictogram"><img class="icon" src="/art/ui/{icon}.webp" alt="" />{amount}</span>
    {/each}
  </span>
  <span class="text">{card.text}</span>
</span>

<style>
  .face {
    position: absolute;
    top: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
    box-sizing: border-box;
    width: var(--card-width);
    height: 100%;
    padding: 0 0 0.4rem;
    overflow: hidden;
    pointer-events: none;
    color: var(--ink);
    background: var(--paper-light);
    border-radius: 12px;
    text-align: center;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    box-shadow: 0 2px 10px rgb(20 28 47 / 0.55);
    transform-origin: 50% 100%;
    transition: transform 160ms ease-out, box-shadow 160ms ease-out;
  }
  /* Border laid over the picture: side by side, a seam shows between them on tilted and enlarged cards. */
  .face::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 2px solid var(--ink);
    border-radius: inherit;
  }
  .picture {
    width: 100%;
    aspect-ratio: 3 / 2;
    object-fit: cover;
    border-bottom: 2px solid var(--lantern);
  }
  .name,
  .type,
  .text {
    padding: 0 0.4rem;
  }
  .name {
    margin-top: 0.2rem;
    font-size: 0.85rem;
    font-weight: 700;
    line-height: 1.15;
  }
  .type {
    font-size: 0.65rem;
    color: var(--ink-soft);
  }
  .pictograms {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.2rem 0.5rem;
    margin: auto 0;
  }
  .pictogram {
    display: flex;
    align-items: center;
    gap: 0.1rem;
    font-weight: 700;
    letter-spacing: 0;
  }
  .text {
    font-size: 0.75rem;
    line-height: 1.25;
    text-transform: none;
    letter-spacing: 0;
  }
  .icon {
    width: 32px;
    height: 32px;
  }
</style>
