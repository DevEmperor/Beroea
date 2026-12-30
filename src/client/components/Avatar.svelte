<script lang="ts">
  import { onColor } from '../../shared/color.ts';

  /** `live`: is reading right now. */
  let { name, color, live = false, size = 38 }: { name: string; color: string; live?: boolean; size?: number } = $props();
  let first = $derived([...name.trim()][0]?.toUpperCase() ?? '?');
</script>

<span class={['avatar', { live }]} style:--c={color} style:--on={onColor(color)} style:--s="{size}px" aria-hidden="true">{first}</span>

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
