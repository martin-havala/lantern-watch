<script lang="ts">
  import { isNight } from '../game/time';
  import { tick } from 'svelte';
  import { distance, hexCorners, hexKey, hexToPixel, type Hex } from '../game/hex';
  import { MONSTERS } from '../game/content/monsters';
  import { describeSite, SITES } from '../game/content/sites';
  import { aimTargets, isActive, strikeRange } from '../game/engine';
  import { stepCost } from '../game/pathing';
  import type { GameState, Monster, Terrain, Tile } from '../game/types';

  interface Props {
    game: GameState;
    reachable: Map<string, number>;
    onTile: (h: Hex) => void;
    onMonster: (id: string) => void;
  }
  let { game, reachable, onTile, onMonster }: Props = $props();

  const SIZE = 30;
  // Width of the outline between neighbouring tiles. The gap it fills is the outline itself, so it is never drawn twice.
  const LINE = 3;
  // Terrain fill inset by half of LINE on every side, so two neighbouring fills are LINE apart.
  const FILL_SIZE = SIZE - LINE / Math.sqrt(3);
  const HEX_FILL = hexCorners(FILL_SIZE);
  const CORNER_UNITS = Array.from({ length: 6 }, (_, i) => {
    const angle = (Math.PI / 180) * (60 * i - 30);
    return [Math.cos(angle), Math.sin(angle)];
  });
  /** Corner points of a hex centred on (x, y) in map coordinates, so ground can be filled by one shared texture. */
  const hexPoints = (x: number, y: number, size: number) =>
    CORNER_UNITS.map(([c, s]) => `${(x + size * c).toFixed(2)},${(y + size * s).toFixed(2)}`).join(' ');
  const FILL: Record<Terrain, string> = {
    hamlet: '#c69a3e',
    meadow: '#8aa37f',
    woods: '#2f6f6b',
    hills: '#8f7a55',
    marsh: '#56705f',
    water: '#1f4f6b',
    rock: '#5b6378',
  };
  /** Terrain types painted as one seamless texture at /art/terrain/{terrain}.webp, by night at /art/terrain-night. Others use the flat fill. */
  const TEXTURED: Terrain[] = ['meadow', 'woods', 'hills', 'marsh', 'water', 'rock'];
  /** Side of one texture repeat in map units. Every hex masks the same world-space texture, so neighbours line up. */
  const TEXTURE_TILE = SIZE * 2;
  const fillFor = (t: Terrain) => (TEXTURED.includes(t) ? `url(#ground-${t})` : FILL[t]);
  const dark = $derived(isNight(game.turn));
  /** Sprite boxes are square and the art keeps its aspect ratio inside them, so each one fits its hex. */
  const PLACE_BOX = SIZE * 1.7;
  const PLAYER_BOX = SIZE * 1.5;
  const monsterBox = (boss: boolean) => SIZE * (boss ? 2 : 1.6);

  const tiles = $derived(
    Object.values(game.tiles).map((t) => ({ ...t, ...hexToPixel(t, SIZE) })),
  );

  const heroPixel = $derived(hexToPixel(game.player, SIZE));

  const bounds = $derived.by(() => {
    const xs = tiles.map((t) => t.x);
    const ys = tiles.map((t) => t.y);
    const pad = SIZE * 1.5;
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    const width = Math.max(...xs) + pad - minX;
    const height = Math.max(...ys) + pad - minY;
    return { minX, minY, width, height };
  });
  const viewBox = $derived(`${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`);

  const MIN_ZOOM = 1;
  const MAX_ZOOM = 3;
  const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
  /** On-screen size of the hamlet when a game starts. */
  const START_HAMLET_PX = 84;
  /** Empty room above the map, so its top rows can be scrolled out from under the plates in the corner. */
  const TOP_ROOM = 240;
  let zoom = $state(1);
  let scroller: HTMLDivElement | undefined = $state();
  let container: HTMLDivElement | undefined = $state();
  let svg: SVGSVGElement | undefined = $state();
  let viewport = $state({ w: 0, h: 0 });
  // Size of the map when it fits the viewport; zoom scales from this.
  const fitWidth = $derived(Math.min(viewport.w, (viewport.h * bounds.width) / bounds.height));
  const fitHeight = $derived((fitWidth * bounds.height) / bounds.width);

  // Measure the outer container, not the scroller: scrollbars shrink the scroller and would feed back into the fit size.
  $effect(() => {
    const el = container;
    if (!el) return;
    const measure = () => (viewport = { w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  });

  // Start zoomed in on the hamlet, which is the centre of the map. Runs once, as soon as the viewport is measured.
  let placed = false;
  $effect(() => {
    const el = scroller;
    if (placed || !el || fitWidth === 0) return;
    placed = true;
    zoom = clampZoom((START_HAMLET_PX * bounds.width) / (PLACE_BOX * fitWidth));
    void tick().then(() => {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      // The room above is left out, which keeps the hamlet midway between the top bar and the hand.
      el.scrollTop = (el.scrollHeight + TOP_ROOM - el.clientHeight) / 2;
    });
  });

  /** Sets the zoom, keeping the map point under (clientX, clientY) in place. */
  async function zoomTo(target: number, clientX: number, clientY: number) {
    const el = scroller;
    const s = svg;
    if (!el || !s) return;
    const next = clampZoom(target);
    const before = s.getBoundingClientRect();
    if (next === zoom || before.width === 0) return;
    const fx = (clientX - before.left) / before.width;
    const fy = (clientY - before.top) / before.height;
    zoom = next;
    await tick();
    const after = s.getBoundingClientRect();
    el.scrollLeft += after.left + fx * after.width - clientX;
    el.scrollTop += after.top + fy * after.height - clientY;
  }

  // Trackpad pinch and Ctrl/Cmd + wheel zoom toward the pointer; a plain wheel still scrolls.
  // Listeners are non-passive so preventDefault can stop the browser's own page zoom.
  $effect(() => {
    const el = scroller;
    if (!el) return;
    let pointer = { x: 0, y: 0 };
    let gestureStart = 1;
    let gesturing = false;
    // Two-finger touch pinch: zoom by finger spacing, and pan with the midpoint.
    let pinch: { distance: number; zoom: number; mid: { x: number; y: number } } | null = null;
    const touchPoints = (touches: TouchList) => {
      const a = touches[0];
      const b = touches[1];
      return {
        distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        mid: { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 },
      };
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      const p = touchPoints(e.touches);
      pinch = { distance: p.distance, zoom, mid: p.mid };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const p = touchPoints(e.touches);
      el.scrollLeft -= p.mid.x - pinch.mid.x;
      el.scrollTop -= p.mid.y - pinch.mid.y;
      pinch.mid = p.mid;
      void zoomTo((pinch.zoom * p.distance) / pinch.distance, p.mid.x, p.mid.y);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
    };
    const onPointerMove = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!e.ctrlKey && !e.metaKey) {
        // Scroll both axes in one step: Safari's native trackpad scroll drifts when a diagonal is split per axis.
        const unit = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : e.deltaMode === WheelEvent.DOM_DELTA_PAGE ? el.clientHeight : 1;
        el.scrollBy({ left: e.deltaX * unit, top: e.deltaY * unit, behavior: 'instant' });
        return;
      }
      const delta = Math.max(-40, Math.min(40, e.deltaY));
      void zoomTo(zoom * Math.exp(-delta * 0.005), e.clientX, e.clientY);
    };
    // Safari reports trackpad pinch as gesture events, and also reports touch pinch as gesture
    // events alongside touch events. Skip gestures during a touch pinch so zoom isn't applied twice.
    const onGestureStart = (e: Event) => {
      e.preventDefault();
      gesturing = pinch === null;
      gestureStart = zoom;
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      if (!gesturing) return;
      void zoomTo(gestureStart * (e as Event & { scale: number }).scale, pointer.x, pointer.y);
    };
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    el.addEventListener('gesturestart', onGestureStart);
    el.addEventListener('gesturechange', onGestureChange);
    return () => {
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('gesturestart', onGestureStart);
      el.removeEventListener('gesturechange', onGestureChange);
    };
  });

  // Mouse drag pans the scroller. Touch already pans natively. A drag past the threshold swallows the click that would follow it.
  $effect(() => {
    const el = scroller;
    if (!el) return;
    const DRAG_THRESHOLD = 5;
    let drag: { x: number; y: number; left: number; top: number; moved: boolean } | null = null;
    let swallowClick = false;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      swallowClick = false;
      drag = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop, moved: false };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        drag.moved = true;
        hideTip();
      }
      el.scrollLeft = drag.left - dx;
      el.scrollTop = drag.top - dy;
    };
    const endDrag = () => {
      if (drag?.moved) swallowClick = true;
      drag = null;
    };
    const onClickCapture = (e: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.stopPropagation();
      e.preventDefault();
    };
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('click', onClickCapture, { capture: true });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('click', onClickCapture, { capture: true });
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };
  });

  const siteAt = $derived(new Map(game.sites.map((s) => [hexKey(s), s])));

  const isPlayer = (h: Hex) => h.q === game.player.q && h.r === game.player.r;
  /** Everything the hero cannot get to this turn is muted: ground, places and monsters alike. */
  const isLit = (h: Hex) => (targets ?? reachable).has(hexKey(h)) || isPlayer(h);
  /** While a card is being aimed, the tiles it can hit take the place of the tiles the hero can reach. */
  const targets = $derived(game.pending?.kind === 'aim' ? aimTargets(game) : null);
  /** A monster counts as reachable when the hero can get within striking range of it. */
  const isMonsterLit = (m: Monster) => tiles.some((t) => distance(t, m) <= (targets ? 1 : strikeRange(game)) && isLit(t));
  /** Tiles that become reachable ease in from the hero outward, so the reveal ripples away from them. */
  const revealDelay = (h: Hex) => `--reveal-delay: ${distance(h, game.player) * 70}ms`;
  const placeKind = (t: Tile) => (t.terrain === 'hamlet' ? 'hamlet' : siteAt.get(hexKey(t))?.kind);
  const monsterPixel = (h: Hex) => hexToPixel(h, SIZE);
  const hamletPixel = hexToPixel({ q: 0, r: 0 }, SIZE);
  /** Active monsters turn to face the hamlet. Sprites are drawn facing right. */
  const facesHamlet = (m: Monster) => isActive(game, m) && hamletPixel.x < monsterPixel(m).x;

  type TipTarget = { kind: 'tile'; tile: Tile } | { kind: 'monster'; id: string };
  let tip = $state<{ x: number; y: number; target: TipTarget } | null>(null);
  /** The tile under the mouse, whether it is the ground, a place or a monster that is pointed at. It is shown unmuted. */
  const hovered = $derived.by(() => {
    if (!tip) return null;
    const { target } = tip;
    if (target.kind === 'tile') return hexKey(target.tile);
    const m = game.monsters.find((x) => x.id === target.id);
    return m ? hexKey(m) : null;
  });
  // Derived from the live game so a monster's hp updates while hovered, and the tip closes once it dies.
  type TipStat = { icon: string; label: string; value: number };
  /** ground: terrain under a place. deeds: what the hero can do there now, without the size of the reward. */
  type Tip = { title: string; note?: string; deeds?: string[]; ground?: string; stats: TipStat[] };
  let tipHeight = $state(0);
  const tipContent = $derived.by((): Tip | null => {
    if (!tip) return null;
    const target = tip.target;
    if (target.kind === 'tile') {
      const { terrain } = target.tile;
      if (terrain === 'hamlet') return { title: terrain, note: 'Your home. Monsters that reach it wear it down.', stats: [] };
      const cost = stepCost(game, terrain);
      if (!Number.isFinite(cost)) return { title: terrain, note: 'Impassable', stats: [] };
      const stats = [{ icon: 'stamina', label: 'Stamina to enter', value: cost }];
      const site = siteAt.get(hexKey(target.tile));
      if (!site) return { title: terrain, stats };
      const { title, text, deeds } = describeSite(game, site.kind);
      return { title, note: text, deeds, ground: terrain, stats };
    }
    const m = game.monsters.find((x) => x.id === target.id);
    if (!m) return null;
    const def = MONSTERS[m.kind];
    const site = siteAt.get(hexKey(m));
    return {
      title: def.name,
      note: site && `At the ${SITES[site.kind].name}`,
      stats: [
        { icon: 'health', label: 'Health', value: m.hp },
        { icon: 'might', label: 'Attack', value: def.dmg },
      ],
    };
  });

  // Touch has no hover, so tooltips only follow the mouse; a tap should not leave one stuck on screen.
  function showTip(e: PointerEvent, target: TipTarget) {
    if (e.pointerType !== 'mouse' || !container) return;
    const box = container.getBoundingClientRect();
    tip = { x: e.clientX - box.left, y: e.clientY - box.top, target };
  }
  function hideTip() {
    tip = null;
  }

  function canStrike(id: string): boolean {
    const m = game.monsters.find((x) => x.id === id);
    if (!m) return false;
    const p = game.player;
    return !targets && p.might > 0 && distance(m, p) <= strikeRange(game) && m.struckTurn !== game.turn;
  }
</script>

<div class="map-view" bind:this={container}>

<div class="scroller" bind:this={scroller} style:padding-top="{TOP_ROOM}px">
<svg
  bind:this={svg}
  {viewBox}
  class="board"
  role="img"
  aria-label="Map of the hamlet and its surroundings"
  style:width={`${fitWidth * zoom}px`}
  style:height={`${fitHeight * zoom}px`}
>
  <defs>
    <radialGradient id="alert-glow">
      <stop offset="0.35" stop-color="#e2562f" stop-opacity="0.6" />
      <stop offset="1" stop-color="#e2562f" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="lantern-light">
      <stop offset="0.1" stop-color="#ffc863" stop-opacity="0.3" />
      <stop offset="0.5" stop-color="#f0a848" stop-opacity="0.12" />
      <stop offset="1" stop-color="#f0a848" stop-opacity="0" />
    </radialGradient>
    {#each TEXTURED as t (t)}
      {#each ['', '-night'] as time (time)}
        <pattern id="ground-{t}{time}" patternUnits="userSpaceOnUse" width={TEXTURE_TILE} height={TEXTURE_TILE}>
          <image href="/art/terrain{time}/{t}.webp" width={TEXTURE_TILE} height={TEXTURE_TILE} preserveAspectRatio="none" />
        </pattern>
      {/each}
    {/each}
  </defs>

  <!-- Ground is drawn in map space, outside the tile groups, so every hex samples the same texture position. -->
  <!-- Muting is a shade overlay, not a CSS filter: Safari ignores CSS filter functions on SVG elements. -->
  {#each tiles as tile (hexKey(tile))}
    <polygon class="ground" points={hexPoints(tile.x, tile.y, FILL_SIZE)} fill={fillFor(tile.terrain)} />
  {/each}
  <!-- Night ground lies over the day's and fades in at dusk. -->
  <g class={['at-night', { dark }]}>
    {#each tiles.filter((t) => TEXTURED.includes(t.terrain)) as tile (hexKey(tile))}
      <polygon points={hexPoints(tile.x, tile.y, FILL_SIZE)} fill="url(#ground-{tile.terrain}-night)" />
    {/each}
  </g>
  {#each tiles as tile (hexKey(tile))}
    <polygon
      class={['shade', { lit: isLit(tile), hovered: hovered === hexKey(tile), dark }]}
      points={hexPoints(tile.x, tile.y, FILL_SIZE)}
      style={revealDelay(tile)}
    />
    {#if targets?.has(hexKey(tile))}
      <polygon class="aim" points={hexPoints(tile.x, tile.y, FILL_SIZE - 1)} />
    {/if}
  {/each}
  <circle
    class={['at-night', 'lantern', { dark }]}
    r={SIZE * 4.2}
    fill="url(#lantern-light)"
    style:transform="translate({heroPixel.x}px, {heroPixel.y}px)"
  />

  {#each tiles as tile (hexKey(tile))}
    <g
      class="tile"
      transform="translate({tile.x} {tile.y})"
      role="button"
      tabindex="-1"
      onclick={() => onTile(tile)}
      onkeydown={(e) => e.key === 'Enter' && onTile(tile)}
      onpointermove={(e) => showTip(e, { kind: 'tile', tile })}
      onpointerleave={hideTip}
    >
      <polygon points={HEX_FILL} fill="transparent" />
      {#if placeKind(tile)}
        <g class={['sprite', { lit: isLit(tile), hovered: hovered === hexKey(tile) }]} style={revealDelay(tile)}>
          {#each ['', '-night'] as time (time)}
            <image
              class={time && ['at-night', { dark }]}
              href="/art/places{time}/{placeKind(tile)}.webp"
              x={-PLACE_BOX / 2}
              y={-PLACE_BOX / 2}
              width={PLACE_BOX}
              height={PLACE_BOX}
            />
          {/each}
        </g>
      {/if}
      {#if isPlayer(tile)}
        <image
          href="/art/hero/lantern-bearer.webp"
          x={-PLAYER_BOX / 2}
          y={-PLAYER_BOX / 2}
          width={PLAYER_BOX}
          height={PLAYER_BOX}
        />
      {/if}
    </g>
  {/each}

  {#each game.monsters as m (m.id)}
    <g
      class={['monster', 'sprite', { boss: m.boss, target: canStrike(m.id), lit: isMonsterLit(m) || isActive(game, m), hovered: hovered === hexKey(m) }]}
      style={revealDelay(m)}
      transform="translate({monsterPixel(m).x} {monsterPixel(m).y})"
      role="button"
      tabindex="-1"
      onclick={(e) => { e.stopPropagation(); onMonster(m.id); }}
      onkeydown={(e) => e.key === 'Enter' && onMonster(m.id)}
      onpointermove={(e) => showTip(e, { kind: 'monster', id: m.id })}
      onpointerleave={hideTip}
    >
      {#if isActive(game, m)}
        <circle class="alert" r={monsterBox(m.boss) * 0.62} fill="url(#alert-glow)" />
      {/if}
      <image
        href="/art/creatures/{m.kind}.webp"
        x={-monsterBox(m.boss) / 2}
        y={-monsterBox(m.boss) / 2}
        width={monsterBox(m.boss)}
        height={monsterBox(m.boss)}
        transform={facesHamlet(m) ? 'scale(-1 1)' : undefined}
      />
      <circle
        class="hp-badge"
        cx={monsterBox(m.boss) * 0.4}
        cy={monsterBox(m.boss) * 0.4}
        r="7"
        style="fill: var(--lantern); stroke: var(--ink); stroke-width: 1.5px"
      />
      <text class="hp" x={monsterBox(m.boss) * 0.4} y={monsterBox(m.boss) * 0.4} text-anchor="middle" dominant-baseline="central">{m.hp}</text>
    </g>
  {/each}

</svg>
</div>

{#if tip && tipContent}
  <div
    bind:offsetHeight={tipHeight}
    class={['tooltip', { 'flip-x': tip.x > viewport.w - 300, 'flip-y': tip.y + tipHeight + 20 > viewport.h && tip.y > tipHeight + 20 }]}
    style:left="{tip.x}px"
    style:top="{tip.y}px"
    role="tooltip"
  >
    <strong>{tipContent.title}</strong>
    {#if tipContent.note}<span>{tipContent.note}</span>{/if}
    {#if tipContent.deeds?.length}
      <ul>
        {#each tipContent.deeds as deed (deed)}<li>{deed}</li>{/each}
      </ul>
    {/if}
    {#if tipContent.stats.length > 0}
      <div class="tip-stats">
        {#if tipContent.ground}<span class="tip-ground">{tipContent.ground}</span>{/if}
        {#each tipContent.stats as { icon, label, value } (icon)}
          <div><img src="/art/ui/{icon}.webp" alt={label} />{value}</div>
        {/each}
      </div>
    {/if}
  </div>
{/if}
</div>

<style>
  .map-view {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: 0;
  }
  /* Grid rather than flex: auto margins on flex items centre overflow on both sides, leaving the start edge unscrollable. */
  .scroller {
    display: grid;
    width: 100%;
    height: 100%;
    overflow: auto;
    /* Dragging, the wheel and touch still scroll. The rule below does the same for older Safari. */
    scrollbar-width: none;
    box-sizing: border-box;
    /* Room to scroll the last rows out from under the hand of cards. */
    padding-bottom: 220px;
    /* One-finger panning stays native; two-finger pinch is handled in script. */
    touch-action: pan-x pan-y;
  }
  .scroller::-webkit-scrollbar {
    display: none;
  }
  .board {
    display: block;
    flex: none;
    margin: auto;
    user-select: none;
  }
  .ground {
    pointer-events: none;
  }
  /* Unreachable land is muted by a shade, and what stands on it lets that shade show through. Land that becomes reachable (and the hero's tile) lifts the shade, delayed by distance from the hero. */
  .shade {
    fill: #5a5a54;
    opacity: 0.7;
    pointer-events: none;
    transition: opacity 0.4s ease, fill 1.8s ease;
  }
  .sprite {
    opacity: 0.45;
    transition: opacity 0.4s ease;
  }
  .shade.lit,
  .sprite.lit {
    transition: opacity 0.5s ease var(--reveal-delay, 0ms), fill 1.8s ease;
  }
  .shade.dark {
    fill: #333c55;
  }
  .shade.lit,
  .shade.hovered {
    opacity: 0;
  }
  .sprite.lit,
  .sprite.hovered {
    opacity: 1;
  }
  /* Answers the mouse at once, without the ripple's delay, and eases back more slowly. */
  .shade.hovered,
  .sprite.hovered {
    transition: opacity 0.2s ease, fill 1.8s ease;
  }
  /* Clicked tiles keep the focus, but cannot be reached by keyboard, so the browser's square frame only gets in the way. */
  .tile,
  .monster {
    outline: none;
  }
  .aim {
    fill: rgb(226 86 47 / 0.18);
    stroke: #e8a04e;
    stroke-width: 2px;
    pointer-events: none;
  }
  /* Comes and goes slowly at dusk and dawn. */
  .at-night {
    opacity: 0;
    pointer-events: none;
    transition: opacity 1.8s ease;
  }
  .at-night.dark {
    opacity: 1;
  }
  /* Follows the hero tile by tile. */
  .lantern {
    transition: opacity 1.8s ease, transform 0.2s linear;
  }
  /* Soft light behind an active monster. A gradient, because Safari ignores CSS filters on SVG elements. */
  .alert {
    pointer-events: none;
  }
  .monster.target image {
    filter: drop-shadow(0 0 2px #e8c066) drop-shadow(0 0 2px #e8c066);
  }
  .monster text {
    fill: var(--paper-light);
    font-size: 12px;
    font-weight: 700;
    pointer-events: none;
  }
  .monster text.hp {
    font-size: 9px;
    fill: var(--ink-deep);
  }
  /* Positioned from the pointer; flips to the left or up near the edges so it stays on the map. */
  .tooltip {
    position: absolute;
    z-index: 5;
    display: grid;
    gap: 2px;
    width: max-content;
    max-width: 260px;
    padding: 6px 10px;
    background: var(--paper-light);
    border: 2px solid var(--ink);
    border-radius: 0;
    box-shadow: 3px 3px 0 var(--ink);
    color: var(--ink);
    font-size: 15px;
    line-height: 1.25;
    pointer-events: none;
    transform: translate(14px, 14px);
  }
  .tooltip strong {
    font-weight: 700;
    text-transform: capitalize;
  }
  .tooltip span {
    color: var(--ink-soft);
    font-size: 13px;
  }
  .tooltip ul {
    margin: 2px 0;
    padding-left: 1.1em;
    font-size: 13px;
  }
  .tip-ground {
    text-transform: capitalize;
  }
  .tip-stats,
  .tip-stats div {
    display: flex;
    align-items: center;
    gap: 4px;
    font-weight: 700;
  }
  .tip-stats {
    gap: 12px;
  }
  .tip-stats img {
    width: 24px;
    height: 24px;
  }
  .tooltip.flip-x {
    transform: translate(calc(-100% - 14px), 14px);
  }
  .tooltip.flip-y {
    transform: translate(14px, calc(-100% - 14px));
  }
  .tooltip.flip-x.flip-y {
    transform: translate(calc(-100% - 14px), calc(-100% - 14px));
  }
</style>
