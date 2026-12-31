<script lang="ts">
  import { untrack } from 'svelte';
  import { CARDS } from '../game/content/cards';
  import type { GameState } from '../game/types';
  import CardFace from './CardFace.svelte';
  import { fade, ms } from './motion';

  interface Props {
    game: GameState;
    message: string;
    /** The hero is still walking. */
    busy: boolean;
    onPlay: (handIndex: number) => void;
    /** Gives up a card in a trade. */
    onPick: (handIndex: number) => void;
    /** Puts the card being aimed back, or walks away from a trade. */
    onCancel: () => void;
  }
  let { game, message, busy, onPlay, onPick, onCancel }: Props = $props();

  const blocked = $derived(busy || game.phase !== 'playing' || game.pending !== null);
  /** A trade: the hand comes to the middle of the screen, larger, and a click gives a card up instead of playing it. */
  const picking = $derived(game.pending?.kind === 'pickHandCard');

  /** The hand lies on an arc: every card turns about one point far below the screen. Sizes in px. */
  const ARC_RADIUS = 2200;
  const CARD_WIDTH = 140;
  const CARD_GAP = 146;
  const MAX_SPREAD = 880;
  const PICK_SCALE = 1.4;
  let handWidth = $state(0);
  /** Narrow screens have no room for larger cards. */
  const scale = $derived(picking ? Math.max(1, Math.min(PICK_SCALE, handWidth / 700)) : 1);
  /** Distance between neighbouring cards. Many cards, or a narrow screen, move closer together and overlap. */
  const gap = $derived(Math.min(CARD_GAP, Math.min(MAX_SPREAD, handWidth / scale - CARD_WIDTH) / Math.max(1, game.hand.length - 1)));
  /** Angle of a card in degrees. */
  const angle = (i: number) => ((i - (game.hand.length - 1) / 2) * gap * 180) / (Math.PI * ARC_RADIUS);
  /** The part of a card its right neighbour leaves uncovered. */
  const openWidth = (i: number) => (i === game.hand.length - 1 ? CARD_WIDTH : Math.min(CARD_WIDTH, gap));

  /** The hand with a lasting key per card, so that neighbours glide together when a card between them goes. */
  type Slot = { id: string; key: number };
  let slots: Slot[] = [];
  let nextKey = 0;
  /** Place in the hand of the card being used right now. */
  let taken = -1;
  const cards = $derived.by(() => {
    const kept = slots.filter((_, i) => i !== taken);
    const same = kept.every((c, i) => c.id === game.hand[i]);
    return (slots = game.hand.map((id, i) => (same && i < kept.length ? kept[i] : { id, key: nextKey++ })));
  });
  /** Runs an action that may take card i out of the hand. */
  function use(i: number, action: (handIndex: number) => void) {
    taken = i;
    action(i);
    void cards; // Works out the new hand while it is known which card went.
    taken = -1;
  }

  // On the way into and out of a trade, the hand glides from where it was to where it is now.
  let hand: HTMLUListElement | undefined = $state();
  let from: { top: number; scale: number } | null = null;
  let glide: Animation | undefined;
  $effect.pre(() => {
    void picking;
    const el = untrack(() => hand);
    if (!el) return;
    const box = el.getBoundingClientRect();
    from = { top: box.top, scale: box.width / el.offsetWidth };
  });
  $effect(() => {
    void picking;
    const el = untrack(() => hand);
    if (!from || !el) return;
    glide?.cancel();
    const start = `translateY(${from.top - el.getBoundingClientRect().top}px) scale(${from.scale})`;
    glide = el.animate([{ transform: start }, { transform: `scale(${untrack(() => scale)})` }], { duration: ms(450), easing: 'cubic-bezier(0.3, 0, 0.2, 1)' });
  });

  /** A card is floating away to the other side of the trade. */
  let giving = $state(false);
  async function give(i: number, button: HTMLElement) {
    if (giving) return;
    giving = true;
    const leaving = button.querySelector('.face')!.animate({ transform: 'translateY(-150px) scale(0.75)', opacity: 0 }, { duration: ms(350), easing: 'ease-in', fill: 'forwards' });
    await leaving.finished;
    giving = false;
    // Escape was pressed meanwhile: the card comes back.
    if (!picking) return leaving.cancel();
    use(i, onPick);
  }
</script>

{#if picking}
  <div class="shade" transition:fade={{ duration: 300 }}></div>
{/if}

<aside class={['bar', { picking }]}>
  {#if game.pending?.kind === 'pickHandCard'}
    <div class="ask" in:fade={{ delay: 150 }}>
      <h2>{game.pending.title}</h2>
      <p>Choose a card to give away for good.</p>
    </div>
  {/if}

  <ul class="hand" aria-label="Hand" bind:this={hand} bind:clientWidth={handWidth} style:--radius="{ARC_RADIUS}px" style:--card-width="{CARD_WIDTH}px" style:--scale={scale}>
    {#each cards as { id, key }, i (key)}
      <li style:--angle="{angle(i)}deg">
        <button class={['card', { unplayable: CARDS[id].unplayable && !picking }]} style:width="{openWidth(i)}px" disabled={!picking && (blocked || CARDS[id].unplayable)} onclick={(e) => (picking ? give(i, e.currentTarget) : use(i, onPlay))}>
          <CardFace {id} />
        </button>
      </li>
    {/each}
  </ul>

  {#if picking}
    <button class="leave" in:fade={{ delay: 150 }} disabled={giving} onclick={onCancel}>Leave</button>
  {/if}

  {#if game.pending?.kind === 'aim'}
    <p class="message" role="status">
      {message || `${game.pending.title}: pick a highlighted tile.`}
      <button onclick={onCancel}>Cancel</button>
    </p>
  {:else if message}
    <p class="message" role="status">{message}</p>
  {/if}
</aside>

<style>
  /* Lies over the bottom of the map; only its parts catch the pointer, so the map between them can still be used. */
  .bar {
    position: absolute;
    inset: auto 0 0;
    z-index: 4;
    padding: 0 1rem;
    pointer-events: none;
  }
  .card {
    pointer-events: auto;
  }
  /* The hand never blinks while the hero walks: a blocked button looks the same, except cards that can never be played. */
  .card:disabled {
    opacity: 1;
  }
  .card:hover :global(.face::after),
  .card:focus-visible :global(.face::after) {
    border-color: var(--lantern);
  }
  .unplayable :global(.face) {
    filter: brightness(0.75) saturate(0.5);
  }
  .hand {
    /* Part of each card below the screen edge until it is pointed at. */
    --tuck: 28px;
    /* How much a card grows and rises while it is pointed at. */
    --lift: 1.3;
    --rise: 14px;
    --card-height: calc(var(--card-width) * 1.72);
    display: grid;
    justify-items: center;
    height: calc(var(--card-height) - var(--tuck));
    transform-origin: 50% 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .hand li {
    grid-area: 1 / 1;
    display: grid;
    width: var(--card-width);
    height: var(--card-height);
    transform: rotate(var(--angle));
    transform-origin: 50% var(--radius);
    /* A layer of its own, or Safari redraws the tilted edges of nearby cards while one is animating. */
    will-change: transform;
    transition: transform 200ms ease;
  }
  /* The button is only the uncovered part of the card and never moves. The face does, and ignores the pointer: an enlarged card must not block its neighbours. */
  .card,
  .card:hover:not(:disabled),
  .card:active:not(:disabled) {
    position: relative;
    height: 100%;
    padding: 0;
    color: var(--ink);
    background: none;
    border: 0;
    outline: none;
    box-shadow: none;
    transform: none;
    transition: none;
  }
  .hand li:hover,
  .hand li:has(:focus-visible) {
    z-index: 1;
    /* The enlarged card is drawn afresh: scaled up as a finished layer, its edges and text would turn rough. */
    will-change: auto;
  }
  .card:hover :global(.face),
  .card:focus-visible :global(.face) {
    /* Comes toward the viewer: larger, still turned as it lies on the arc, and clear of the screen edge. */
    --sag: calc((var(--radius) - var(--card-height)) * (1 - cos(var(--angle))));
    transform: translateY(calc(-1 * var(--tuck) - var(--sag) - var(--rise))) scale(var(--lift));
    box-shadow: 0 18px 34px rgb(20 28 47 / 0.7);
  }
  .shade {
    position: fixed;
    inset: 0;
    z-index: 4;
    background: rgb(20 28 47 / 0.85);
    pointer-events: none;
  }
  /* The bar takes the whole screen, over the shade, with the question written straight on it. */
  .picking {
    position: fixed;
    inset: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    justify-items: center;
    gap: 2.6rem;
    padding: 1rem;
    pointer-events: auto;
  }
  .ask {
    color: var(--paper-light);
    text-align: center;
  }
  .ask h2 {
    margin: 0 0 0.4rem;
    color: var(--lantern);
    font-size: 2rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .ask p {
    margin: 0;
    font-size: 1.15rem;
  }
  .picking .hand {
    --tuck: 0px;
    --lift: 1.08;
    --rise: 0px;
    width: 100%;
    /* Scaling leaves the layout alone, so the extra height is added by hand. */
    margin-bottom: calc(var(--card-height) * (var(--scale) - 1));
    transform: scale(var(--scale));
  }
  .picking .hand li {
    will-change: auto;
  }
  .leave {
    padding: 0.6rem 1.6rem;
  }
  .leave:disabled {
    opacity: 1;
  }
  .message {
    position: absolute;
    left: 50%;
    bottom: calc(100% + 1.2rem);
    margin: 0;
    padding: 0.4rem 0.9rem;
    transform: translateX(-50%);
    color: var(--ember-text);
    background: var(--paper-light);
    border: 2px solid var(--ink);
    font-weight: 700;
    font-size: 0.9rem;
  }
  .message button {
    margin-left: 0.6rem;
    padding: 0.2rem 0.6rem;
    font-size: 0.8rem;
    pointer-events: auto;
  }
  /* Touch has no hover, so the card text must always be in view. */
  @media (hover: none) {
    .hand {
      --tuck: 0px;
    }
  }
</style>
