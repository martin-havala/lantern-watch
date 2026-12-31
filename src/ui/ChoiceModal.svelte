<script lang="ts">
  import type { GameState } from '../game/types';
  import { fade } from './motion';

  interface Props {
    game: GameState;
    onChoose: (optionIndex: number) => void;
    onLeave: () => void;
  }
  let { game, onChoose, onLeave }: Props = $props();

  const pending = $derived(game.pending);

  /** Nothing to decide: a result, or a place with nothing to offer. */
  const onlyTells = $derived(pending?.kind === 'news' || (pending?.kind === 'choice' && pending.options.length === 0));

  /** A click beside a window that only tells something closes it. One that asks for a decision stays. The second click of a double-click does not count: it was meant for the window before. */
  function onBackdrop(e: MouseEvent) {
    if (onlyTells && e.target === e.currentTarget && e.detail === 1) onLeave();
  }
</script>

<svelte:window onkeydown={(e) => pending && e.key === 'Escape' && onLeave()} />

<!-- Aiming happens on the map and a trade in the hand, so they have no window; Escape still cancels them. -->
{#if pending?.kind === 'choice' || pending?.kind === 'news'}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Escape closes it too) -->
  <div class="backdrop" transition:fade onclick={onBackdrop}>
    <!-- When one window follows another, they cross over while the backdrop stays. -->
    {#key pending}
      <div class="dialog" transition:fade role="dialog" aria-modal="true" aria-label={pending.title}>
        <h2>{pending.title}</h2>
        <p>{pending.text}</p>
        {#if pending.kind === 'choice' && pending.options.length > 0}
          <div class="options">
            {#each pending.options as option, i (i)}
              <button
                disabled={(option.cost ?? 0) > game.player.gold}
                onclick={() => onChoose(i)}
              >
                {option.label}
              </button>
            {/each}
          </div>
        {/if}
        <button class="leave" onclick={onLeave}>{pending.kind === 'news' ? 'Continue' : 'Leave'}</button>
      </div>
    {/key}
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgb(20 28 47 / 0.7);
    display: grid;
    place-items: center;
    padding: 1rem;
  }
  .dialog {
    grid-area: 1 / 1;
    background-color: var(--paper);
    background-image: var(--grain);
    color: var(--ink);
    border: 3px solid var(--ink);
    border-radius: 0;
    box-shadow: 8px 8px 0 var(--ink-deep);
    padding: 1.25rem;
    max-width: 30rem;
    width: 100%;
    display: grid;
    gap: 0.75rem;
  }
  h2 {
    margin: 0;
    font-size: 1.3rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  p {
    margin: 0;
  }
  .options {
    display: grid;
    gap: 0.5rem;
  }
  .leave {
    justify-self: end;
  }
  .options button {
    width: 100%;
    text-align: left;
  }
</style>
