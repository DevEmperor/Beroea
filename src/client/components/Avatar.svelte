<script lang="ts">
  import { onColor } from '../../shared/color.ts';
  import { pictureUrl } from '../../shared/types.ts';
  import { firstLetter } from '../lib/format.ts';

  /** `live`: is reading right now. The first letter stands in until the picture is there, and without a connection. */
  let { name, color, picture = null, live = false, size = 38 }: { name: string; color: string; picture?: string | null; live?: boolean; size?: number } = $props();
  let first = $derived(firstLetter(name));
  let missing = $state<string | null>(null);
</script>

<span class={['avatar', { live }]} style:--c={color} style:--on={onColor(color)} style:--s="{size}px" aria-hidden="true"
  >{first}{#if picture && picture !== missing}{#key picture}<img src={pictureUrl(picture)} alt="" draggable="false" onerror={() => (missing = picture)} />{/key}{/if}</span
>

<style>
  .avatar {
    width: var(--s);
    height: var(--s);
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--c);
    color: var(--on);
    font-weight: 650;
    font-size: calc(var(--s) * 0.43);
    line-height: 1;
    position: relative;
    flex: none;
    user-select: none;
  }
  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
  }
  /* The ring round someone who is reading draws itself once and then stays. */
  .avatar::after {
    content: '';
    position: absolute;
    inset: -4px;
    border-radius: 50%;
    border: 2.5px solid var(--c);
    opacity: 0;
    transform: scale(0.82);
    transition:
      opacity 0.3s,
      transform 0.5s var(--pop);
  }
  .avatar.live::after {
    opacity: 1;
    transform: none;
  }
</style>
