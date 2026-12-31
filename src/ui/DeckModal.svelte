<script lang="ts">
  import { CARDS } from '../game/content/cards';
  import type { GameState } from '../game/types';
  import CardFace from './CardFace.svelte';
  import { fade } from './motion';

  interface Props {
    game: GameState;
    onClose: () => void;
  }
  let { game, onClose }: Props = $props();

  let dialog: HTMLDialogElement | undefined = $state();
  $effect(() => dialog?.showModal());

  /** Every card the player owns, duplicates included. Sorted by type and name, so the order of the draw pile stays unknown. */
  const cards = $derived(
    [
      { where: 'In hand', ids: game.hand },
      { where: 'Played', ids: game.inPlay },
      { where: 'Draw pile', ids: game.drawPile },
      { where: 'Discard pile', ids: game.discard },
    ]
      .flatMap(({ where, ids }) => ids.map((id) => ({ id, where })))
      .sort((a, b) => CARDS[a.id].type.localeCompare(CARDS[b.id].type) || CARDS[a.id].name.localeCompare(CARDS[b.id].name)),
  );
</script>

<!-- The dialog fills the screen and is its own backdrop, so both fade as one. A click on it, not on its content, closes it, unless it is the second click of a double-click on View deck. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (Escape closes it too) -->
<dialog
  bind:this={dialog}
  transition:fade
  onoutroend={() => dialog?.close()}
  oncancel={(e) => {
    e.preventDefault();
    onClose();
  }}
  onclose={onClose}
  onclick={(e) => e.target === dialog && e.detail === 1 && onClose()}
  aria-label="Your deck"
>
  <div class="content">
    <header>
      <h2>Your deck</h2>
      <span>{cards.length} card{cards.length === 1 ? '' : 's'}</span>
      <button onclick={onClose}>Close</button>
    </header>
    <ul>
      {#each cards as { id, where }, i (i)}
        <li>
          <div class="slot"><CardFace {id} /></div>
          <span>{where}</span>
        </li>
      {/each}
    </ul>
  </div>
</dialog>

<style>
  dialog {
    box-sizing: border-box;
    width: 100vw;
    max-width: none;
    height: 100dvh;
    max-height: none;
    padding: 1rem;
    background: rgb(20 28 47 / 0.7);
    border: 0;
  }
  dialog[open] {
    display: grid;
    place-items: center;
  }
  dialog::backdrop {
    background: none;
  }
  .content {
    box-sizing: border-box;
    width: min(73rem, 100%);
    max-height: calc(100dvh - 2rem);
    padding: 0 1.25rem 1.25rem;
    overflow-y: auto;
    color: var(--ink);
    background-color: var(--paper);
    background-image: var(--grain);
    border: 3px solid var(--ink);
    box-shadow: 8px 8px 0 var(--ink-deep);
  }
  header {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: baseline;
    gap: 0.8rem;
    margin: 0 -1.25rem 1rem;
    padding: 0.9rem 1.25rem;
    background: var(--paper);
    border-bottom: 2px solid var(--lantern);
  }
  header button {
    margin-left: auto;
  }
  h2 {
    margin: 0;
    font-size: 1.3rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  ul {
    --card-width: 140px;
    display: grid;
    grid-template-columns: repeat(auto-fit, var(--card-width));
    justify-content: center;
    gap: 1.2rem 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    align-content: start;
    justify-items: center;
    text-align: center;
    text-wrap: balance;
  }
  .slot {
    position: relative;
    width: var(--card-width);
    height: calc(var(--card-width) * 1.72);
    margin-bottom: 0.4rem;
  }
  li span {
    color: var(--ink-soft);
    font-size: 0.8rem;
  }
</style>
