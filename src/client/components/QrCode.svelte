<script lang="ts">
  import { qrPath } from '../lib/qr.ts';

  /** Always dark on white, also at night: many cameras do not read it the other way round. */
  let { text, label }: { text: string; label: string } = $props();
  let code = $derived(qrPath(text));
</script>

<svg viewBox="-4 -4 {code.size + 8} {code.size + 8}" role="img" aria-label={label} shape-rendering="crispEdges"><path d={code.path} /></svg>

<style>
  svg {
    display: block;
    width: 100%;
    background: #fff;
    border-radius: 18px;
  }
  path {
    fill: color-mix(in oklab, var(--accent) 45%, #000);
  }
</style>
