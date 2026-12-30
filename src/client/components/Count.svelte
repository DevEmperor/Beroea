<script lang="ts">
  /** A number that rolls to its new value, digit by digit. */
  let { value }: { value: number } = $props();
  let digits = $derived([...String(value)].map(Number));
</script>

<span class="count"><span class="vh">{value}</span><span aria-hidden="true">{#each digits as d, i (digits.length - i)}<i style:--d={d}><u>{d}</u><b>0<br />1<br />2<br />3<br />4<br />5<br />6<br />7<br />8<br />9</b></i>{/each}</span></span>

<style>
  .count,
  .count > span[aria-hidden] {
    display: inline-flex;
    position: relative;
  }
  i {
    display: inline-block;
    height: 1.2em;
    line-height: 1.2em;
    overflow: hidden;
    font-style: normal;
    vertical-align: bottom;
    position: relative;
  }
  /* The digit itself gives the width, the column that rolls lies over it. */
  u {
    visibility: hidden;
  }
  b {
    position: absolute;
    inset: 0 auto auto 50%;
    translate: -50% 0;
    text-align: center;
    font-weight: inherit;
    transform: translateY(calc(var(--d) * -10%));
    transition: transform 0.55s var(--out);
  }
</style>
