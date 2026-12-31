<script lang="ts">
  import { untrack } from 'svelte';
  import Board from './ui/Board.svelte';
  import Panel from './ui/Panel.svelte';
  import Turn from './ui/Turn.svelte';
  import Stats from './ui/Stats.svelte';
  import ChoiceModal from './ui/ChoiceModal.svelte';
  import DeckModal from './ui/DeckModal.svelte';
  import GainedCard from './ui/GainedCard.svelte';
  import { fade } from './ui/motion';
  import { attackMonster, castAt, endTurn, leavePlace, newGame, pickHandCard, playCard, resolveChoice, walk } from './game/engine';
  import type { Hex } from './game/hex';
  import { playerCosts } from './game/pathing';
  import { timeLabel } from './game/time';

  const randomSeed = () => Math.floor(Math.random() * 1_000_000);

  let seed = $state(randomSeed());
  let game = $state(newGame(untrack(() => seed), 'normal'));
  let message = $state('');
  let deckOpen = $state(false);

  /** Pause after each tile the hero walks. Nothing else can be done until the walk is over. */
  const STEP_MS = 200;
  let walking = $state(false);

  const reachable = $derived(playerCosts(game));

  function restart() {
    seed = randomSeed();
    game = newGame(seed, 'normal');
    message = '';
    walking = false;
  }

  function report(err: string | null) {
    message = err ?? '';
  }

  async function onTile(h: Hex) {
    if (walking) return;
    if (game.pending?.kind === 'aim') return report(castAt(game, h));
    const current = game;
    const steps = walk(current, h);
    walking = true;
    let step = steps.next();
    while (!step.done) {
      await new Promise((done) => setTimeout(done, STEP_MS));
      // A new game was started during the walk.
      if (game !== current) return;
      step = steps.next();
    }
    walking = false;
    report(step.value);
  }

  function onMonster(id: string) {
    if (walking) return;
    const m = game.monsters.find((x) => x.id === id);
    report(m && game.pending?.kind === 'aim' ? castAt(game, m) : attackMonster(game, id));
  }

  function onPlay(handIndex: number) {
    report(playCard(game, handIndex));
  }

  function onEndTurn() {
    report(endTurn(game));
  }

  function onChoose(optionIndex: number) {
    report(resolveChoice(game, optionIndex));
  }

  function onLeave() {
    report(leavePlace(game));
  }

  function onPickHand(handIndex: number) {
    report(pickHandCard(game, handIndex));
  }
</script>

<!-- Keyed so a new game starts with a fresh board: zoom, scroll and tooltip reset. -->
{#key game}
  <div class="game">
    <header>
      <div>
        <strong>Lantern Watch</strong>
        <span class="meta">{game.difficulty} · seed {seed}</span>
      </div>
      <button onclick={restart}>New game</button>
    </header>

    <div class="layout">
      <div class="map">
        <Board game={game} {reachable} {onTile} {onMonster} />
      </div>
      <div class="plates">
        <Stats player={game.player} />
        <Turn game={game} busy={walking} onDeck={() => (deckOpen = true)} {onEndTurn} />
      </div>
      <Panel game={game} {message} busy={walking} {onPlay} onPick={onPickHand} onCancel={onLeave} />
    </div>
  </div>

  <ChoiceModal game={game} {onChoose} {onLeave} />
  <GainedCard game={game} onClose={onLeave} />

  {#if deckOpen}
    <DeckModal game={game} onClose={() => (deckOpen = false)} />
  {/if}
{/key}

<!-- Outside the key, so it can fade away over the new game. -->
{#if game.phase !== 'playing'}
  <div class="backdrop" transition:fade>
    <div class="dialog" role="dialog" aria-modal="true" aria-label="Game over">
      {#if game.phase === 'won'}
        <img class="hamlet" src="/art/hamlet.webp" alt="Lantern Watch at dawn" />
        <h2>The hamlet holds</h2>
        <p>The Ashen Colossus fell on {timeLabel(game.turn)}. Lantern Watch is safe.</p>
      {:else}
        <h2>The watch is lost</h2>
        <p>The hamlet fell on {timeLabel(game.turn)}.</p>
      {/if}
      <button onclick={restart}>New game</button>
    </div>
  </div>
{/if}

<style>
  .game {
    display: flex;
    flex-direction: column;
    height: 100vh;
    height: 100dvh;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.5rem 1rem;
    background: var(--ink-deep);
    border-bottom: 3px solid var(--lantern);
  }
  header > * {
    white-space: nowrap;
  }
  header strong,
  .meta {
    display: block;
    line-height: 1.25;
  }
  header strong {
    font-size: 1.1rem;
    color: var(--lantern);
    text-transform: uppercase;
    letter-spacing: 0.18em;
  }
  .meta {
    font-size: 0.85rem;
    color: rgb(239 230 204 / 0.75);
    text-transform: capitalize;
    letter-spacing: 0.04em;
  }
  .layout {
    position: relative;
    /* Keeps the plates and the hand, which lie over the map, below the windows. */
    isolation: isolate;
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    flex: 1;
    min-height: 0;
    /* Cards lifted out of the hand must not make the page scroll. */
    overflow: hidden;
  }
  .map {
    display: grid;
    /* Fixed tracks: otherwise the zoomed board widens its column and the map's fit size grows with it. */
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    place-items: center;
    min-height: 0;
    overflow: hidden;
    /* Shows through the gaps between hexes, so it reads as the ink outline of the painted map. */
    background: radial-gradient(ellipse at 50% 40%, var(--ink), var(--ink-deep));
  }
  /* Two plates of one width over the top left of the map. */
  .plates {
    position: absolute;
    top: 1rem;
    left: 1rem;
    z-index: 4;
    display: grid;
    gap: 0.8rem;
    /* Fits five hearts with their usual overlap; longer rows stack tighter. */
    width: 240px;
  }
  /* Stacked, they would hide the hero on a phone, so there they stand side by side. */
  @media (max-width: 860px) {
    .plates {
      right: 1rem;
      grid-template-columns: minmax(0, 1fr) 9.5rem;
      align-items: start;
      width: auto;
    }
  }
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgb(20 28 47 / 0.7);
    display: grid;
    place-items: center;
    padding: 1rem;
  }
  .dialog {
    background-color: var(--paper);
    background-image: var(--grain);
    color: var(--ink);
    border: 3px solid var(--ink);
    border-radius: 0;
    box-shadow: 8px 8px 0 var(--ink-deep);
    padding: 1.5rem;
    max-width: 26rem;
    display: grid;
    gap: 0.75rem;
  }
  .dialog h2 {
    margin: 0;
    font-size: 1.5rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .dialog p {
    margin: 0;
  }
  .hamlet {
    width: 100%;
    border: 2px solid var(--ink);
  }
</style>
