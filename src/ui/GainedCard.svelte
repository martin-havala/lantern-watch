<script lang="ts">
  import type { GameState } from '../game/types';
  import CardFace from './CardFace.svelte';
  import { fade, ms } from './motion';

  interface Props {
    game: GameState;
    onClose: () => void;
  }
  let { game, onClose }: Props = $props();

  type Gained = Extract<NonNullable<GameState['pending']>, { kind: 'gained' }>;
  const open = $derived(game.pending?.kind === 'gained');
  /** Stays the same after closing, while the window is still fading. */
  let last: Gained | undefined;
  const shown = $derived.by(() => (last = game.pending?.kind === 'gained' ? game.pending : last));

  const pop = (_: Element) => ({
    delay: ms(100),
    duration: ms(450),
    easing: (t: number) => 1 - (1 - t) ** 3,
    css: (t: number, u: number) => `opacity: ${Math.min(1, t * 2)}; transform: translateY(${60 * u}px) scale(${1 - 0.4 * u})`,
  });
  /** The card shrinks away to where it went: down into the hand, or to the button that opens the deck. */
  function stow(node: Element, { to }: { to: 'discard' | 'hand' }) {
    const card = node.getBoundingClientRect();
    const deck = to === 'discard' ? document.querySelector('[data-deck]')?.getBoundingClientRect() : undefined;
    const x = (deck ? deck.x + deck.width / 2 : innerWidth / 2) - (card.x + card.width / 2);
    const y = (deck ? deck.y + deck.height / 2 : innerHeight) - (card.y + card.height / 2);
    return {
      duration: ms(450),
      easing: (t: number) => t * t * (3 - 2 * t),
      css: (t: number, u: number) => `opacity: ${Math.min(1, t * 3)}; transform: translate(${x * u}px, ${y * u}px) scale(${1 - 0.8 * u})`,
    };
  }
</script>

{#if open && shown}
  <!-- A click anywhere closes it, except the second one of a double-click, which was meant for the window before. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Escape closes it too) -->
  <div class="shade" transition:fade onclick={(e) => e.detail === 1 && onClose()}></div>
  <div class="stage" role="dialog" aria-modal="true" aria-label={shown.title}>
    <div class="say" transition:fade>
      <h2>{shown.title}</h2>
      <p>{shown.to === 'hand' ? 'It is in your hand, ready to play.' : 'It goes to your discard pile until the deck is shuffled.'}</p>
    </div>
    <div class="card" in:pop out:stow={{ to: shown.to }}><div class="slot"><CardFace id={shown.cardId} /></div></div>
    <button transition:fade onclick={onClose}>Continue</button>
  </div>
{/if}

<style>
  .shade,
  .stage {
    position: fixed;
    inset: 0;
  }
  .shade {
    background: rgb(20 28 47 / 0.85);
  }
  /* Lets the pointer through, so the map can be used while the card is still on its way. */
  .stage {
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 2rem;
    padding: 1rem;
    pointer-events: none;
  }
  .say {
    color: var(--paper-light);
    text-align: center;
  }
  h2 {
    margin: 0 0 0.4rem;
    color: var(--lantern);
    font-size: clamp(1.4rem, 6vw, 2rem);
    line-height: 1.1;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  p {
    margin: 0;
    font-size: 1.15rem;
  }
  .card {
    --card-width: 140px;
    --scale: 1.7;
    width: calc(var(--card-width) * var(--scale));
    height: calc(var(--card-width) * 1.72 * var(--scale));
  }
  .slot {
    position: relative;
    width: var(--card-width);
    height: calc(var(--card-width) * 1.72);
    transform: scale(var(--scale));
    transform-origin: 0 0;
  }
  button {
    padding: 0.6rem 1.6rem;
    pointer-events: auto;
  }
  @media (max-height: 700px) {
    .stage {
      gap: 1rem;
    }
    .card {
      --scale: 1.2;
    }
  }
</style>
