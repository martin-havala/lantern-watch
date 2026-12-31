<script lang="ts">
  import { isNight, NIGHT_MIGHT_LOSS, NIGHT_STAMINA_LOSS, timeLabel } from '../game/time';
  import type { GameState } from '../game/types';

  interface Props {
    game: GameState;
    /** The hero is still walking. */
    busy: boolean;
    onDeck: () => void;
    onEndTurn: () => void;
  }
  let { game, busy, onDeck, onEndTurn }: Props = $props();

  const blocked = $derived(busy || game.phase !== 'playing' || game.pending !== null);
  const dark = $derived(isNight(game.turn));
</script>

<section class="status">
  <h2><img src="/art/ui/{dark ? 'moon' : 'sun'}.webp" alt="" />{timeLabel(game.turn)}</h2>
  {#if dark}
    <p class="dark">
      <strong>Darkness</strong>
      <span title="Attack">−{NIGHT_MIGHT_LOSS}<img src="/art/ui/might.webp" alt="attack" /></span>
      <span title="Stamina">−{NIGHT_STAMINA_LOSS}<img src="/art/ui/stamina.webp" alt="stamina" /></span>
    </p>
  {/if}
  {#each game.blows as { name, lost, blocked }, i (i)}
    <p class="blow">
      <span><strong>{name}</strong> hit you</span>
      {#if blocked > 0}<span title="Taken by your shield">−{blocked}<img src="/art/ui/shield.webp" alt="shield" /></span>{/if}
      {#if lost > 0 || blocked === 0}<span title="Health">−{lost}<img src="/art/ui/health.webp" alt="health" /></span>{/if}
    </p>
  {/each}
  {#if game.omen}
    <p><strong>{game.omen.name}.</strong> {game.omen.text}</p>
  {/if}
  {#if game.player.poisonTurns > 0}
    <p class="ailment">Poisoned, {game.player.poisonTurns} turn{game.player.poisonTurns === 1 ? '' : 's'} left</p>
  {/if}
  {#if game.player.frozen}
    <p class="ailment">Turned to stone</p>
  {/if}
  <p class="piles">Draw {game.drawPile.length} · Discard {game.discard.length}</p>
  <div class="actions">
    <button data-deck onclick={onDeck} disabled={blocked}>View deck</button>
    <button class="end" onclick={onEndTurn} disabled={blocked}>End turn</button>
  </div>
</section>

<style>
  .status {
    display: grid;
    gap: 0.3rem;
    padding: 0.7rem 0.9rem;
    background-color: var(--paper);
    background-image: var(--grain);
    color: var(--ink);
    border: 2px solid var(--ink);
    box-shadow: inset 0 0 0 3px var(--paper), inset 0 0 0 4px var(--lantern), 3px 3px 0 var(--ink-deep);
    font-size: 0.85rem;
  }
  .status h2 {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    font-size: 1.3rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .status h2 img {
    width: 32px;
    height: 32px;
    margin: -4px 0;
  }
  .status p {
    margin: 0;
    text-wrap: pretty;
  }
  /* A few words, then what it costs in pictograms. */
  .status .dark,
  .status .blow,
  .status [title] {
    display: flex;
    align-items: center;
  }
  .status .dark,
  .status .blow {
    flex-wrap: wrap;
    gap: 0 0.5rem;
  }
  .status [title] {
    font-weight: 700;
  }
  .status [title] img {
    width: 22px;
    height: 22px;
  }
  .status .ailment {
    color: var(--ember-text);
    font-weight: 700;
  }
  .actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
    margin-top: 0.2rem;
  }
  .actions button {
    padding: 0.45rem 0.2rem;
    font-size: 0.8rem;
    letter-spacing: 0.05em;
    white-space: nowrap;
  }
  .actions .end {
    color: var(--paper-light);
    background: var(--ember);
  }
  .actions .end:hover:not(:disabled) {
    background: var(--ink);
  }
  /* The buttons never blink while the hero walks: a blocked one looks the same. */
  .actions button:disabled {
    opacity: 1;
    box-shadow: 3px 3px 0 var(--ink);
  }
  .status .piles {
    color: var(--ink-soft);
    font-variant-numeric: tabular-nums;
  }
  @media (max-width: 860px) {
    .status {
      padding: 0.6rem 0.7rem;
    }
    .status h2 {
      gap: 0.3rem;
      font-size: 1.1rem;
      white-space: nowrap;
    }
    .status h2 img {
      width: 24px;
      height: 24px;
    }
    /* The two pictograms say it alone. */
    .dark strong {
      display: none;
    }
    .actions {
      grid-template-columns: 1fr;
    }
  }
</style>
