<script lang="ts" module>
  /** Small things that stand between the books, one for each part of the Bible and two more for empty places. */
  const THINGS = {
    // The two tablets of the law
    tablets:
      '<path class="f3" d="M7 96V46a16.5 16.5 0 0 1 33 0V96z"/><path class="f4" d="M7 96V46a16.5 16.5 0 0 1 28.4-11.4A16.5 16.5 0 0 0 11 46v50z"/><path class="f4" d="M37 96V38a18 18 0 0 1 36 0V96z"/><path class="f5" d="M37 96V38a18 18 0 0 1 31.6-11.8A18 18 0 0 0 41.4 38v58z"/><path class="l2" stroke-width="1.7" stroke-linecap="round" opacity=".7" d="M15 54h9m3 0h6M15 62h5m3 0h10M15 70h11m3 0h4M15 78h7m3 0h8M15 86h10"/><path class="l2" stroke-width="1.7" stroke-linecap="round" opacity=".7" d="M46 46h10m3 0h6M46 55h6m3 0h10M46 64h12m3 0h4M46 73h7m3 0h9M46 82h11m3 0h5"/>',
    // The jar of oil and the crown: Samuel anoints the king
    jar:
      '<path class="f4" d="M23 96C9 88 4 73 8 58c2.400-8 7.500-12 13-15V31h-4v-6h24v6h-4v12c5.500 3 10.600 7 13 15 4 15-1 30-15 38z"/><path class="f5" d="M19 90C10 82 8 70 11 59c2-7 7-10.500 12.500-13V31H27v17c-6 3-10 7-11.500 13C13 72 14 82 19 90z"/><path class="l2" stroke-width="1.800" d="M7.500 62h43M7.300 72h43.500"/><path class="l3" stroke-width="1.500" stroke-linejoin="round" d="M8 70l4.300-6 4.300 6 4.300-6 4.300 6 4.300-6 4.300 6 4.300-6 4.300 6 4.300-6 3.700 5"/><path class="l4" stroke-width="3.200" d="M20 34C9 34 7 44 10 52M38 34c11 0 13 10 10 18"/><path class="f3" d="M52 96l-3.500-19 7.500 7 6-13 6 13 7.500-7L72 96z"/><path class="f5" d="M52 96l-.9-5h21.800l-.9 5z"/><g class="f5"><circle cx="48.500" cy="76" r="2"/><circle cx="62" cy="70" r="2.300"/><circle cx="75.500" cy="76" r="2"/></g>',
    // David's harp
    harp:
      '<path class="f2" d="M18 96v-5h44v5z"/><path class="f4" d="M34 91C10 78 4 44 17 17c2.500-5 8.500-4 7.300 1.500C19 44 22 68 38 84z"/><path class="f3" d="M46 91c24-13 30-47 17-74-2.500-5-8.500-4-7.300 1.500C61 44 58 68 42 84z"/><path class="f5" d="M31 88C10 74 6 44 18 18c-6 26-3 50 16 66z"/><path class="f3" d="M27 91c0-8 5-13 13-13s13 5 13 13z"/><path class="f2" d="M13 32.500h54v5.500H13z"/><path class="l2" stroke-width="1.100" d="M29 38l3.500 43M34.500 38l1.800 41M40 38v40.500M45.500 38l-1.800 41M51 38l-3.500 43"/><g class="f5"><circle cx="29" cy="35" r="1.500"/><circle cx="34.500" cy="35" r="1.500"/><circle cx="40" cy="35" r="1.500"/><circle cx="45.500" cy="35" r="1.500"/><circle cx="51" cy="35" r="1.500"/></g>',
    // A scroll, as Jeremiah had it written
    scroll:
      '<path class="f6" d="M14 33h52v55H14z"/><path class="f5" d="M14 33h7v55h-7zM60 33h6v55h-6z"/><path class="l3" stroke-width="1.600" stroke-linecap="round" opacity=".75" d="M26 43h28M26 50h22M26 57h28M26 64h25M26 71h28M26 78h16"/><path class="f3" d="M7 28h10v65H7zM63 28h10v65H63z"/><path class="f4" d="M8.800 28h2.800v65H8.800zM64.800 28h2.800v65h-2.800z"/><path class="f2" d="M5.500 25.500h13v3.500h-13zM61.500 25.500h13v3.500h-13zM5.500 92.500h13V96h-13zM61.500 92.500h13V96h-13zM10 25.500v-5a2 2 0 0 1 4 0v5zM66 25.500v-5a2 2 0 0 1 4 0v5z"/>',
    // Five loaves and two fish
    basket:
      '<path class="f3" d="M44 58c5-13 14-21 25-23l7-5-1 7 4 6-7-.500C66 53 57 60 47 63z"/><path class="f4" d="M47 58c5-10 12-17 21-19-4 9-11 16-19 21z"/><circle class="f0" cx="51" cy="55.500" r="1.300"/><ellipse class="f5" cx="22" cy="62" rx="14" ry="10"/><ellipse class="f4" cx="42" cy="61" rx="14" ry="10.500"/><ellipse class="f5" cx="59" cy="65" rx="12" ry="8"/><path class="l3" stroke-width="1.500" stroke-linecap="round" d="M15 57l6 6M20 54l7 7M36 55l6 6M41 53l7 7M54 60l5 5"/><path class="f3" d="M5 66h70c-1 17-8 30-18 30H23C13 96 6 83 5 66z"/><path class="f4" d="M3.500 63.500h73v6h-73z"/><path class="l2" stroke-width="1.300" opacity=".8" d="M8 77h64M12 86h56M18 69.500l4 26M29 69.500l2 26.500M40 69.500V96M51 69.500L49 96M62 69.500l-4 26"/>',
    // Letters: paper roll with a seal, ink and quill
    letter:
      '<path class="f5" d="M50 71C46 50 53 24 73 8c3 17-2 40-17 55z"/><path class="f4" d="M52 71C52 50 58 28 73 8c-4 22-8 40-17 55z"/><path class="l2" stroke-width="1.400" stroke-linecap="round" d="M50 84C50 62 56 34 72 11"/><path class="f2" d="M42 96c-5 0-7-4-7-10 0-7 3-10 8-11v-5h16v5c5 1 8 4 8 11 0 6-2 10-7 10z"/><path class="f3" d="M42 96c-5 0-7-4-7-10 0-7 3-10 8-11v-5h4v7c-5 1-7 4-7 9 0 5 1 8 5 10z"/><path class="f1" d="M41.500 68h19v3.500h-19z"/><path class="f6" d="M8 82h26a7 7 0 0 1 0 14H8a7 7 0 0 1 0-14z"/><path class="f5" d="M8 92h29c-1 2.500-2 4-3 4H8a7 7 0 0 1-6-4z"/><path class="l4" stroke-width="1.300" d="M8 85.500a3.500 3.500 0 1 1-3.500 3.500"/><path class="f3" d="M19 81.500h4v15h-4z"/><circle class="f2" cx="21" cy="89" r="4.600"/><path class="l5" stroke-width="1.200" d="M21 86.500v5M19 88h4"/>',
    // A lamp of clay
    lamp:
      '<path class="fg" opacity=".5" d="M71 34a18 18 0 1 1-.1 0z"/><path class="f5" d="M71 64c-5-1-6-6-4-10 1.500-3 3.500-4.500 3.700-9 4 2.500 6.300 7 6.300 11.500 0 4.500-2.500 7.500-6 7.500z"/><path class="fg" d="M71 63c-2.500-.5-3-3.500-2-5.500 1-1.700 2-2.500 2-5 2.300 1.500 3.500 4 3.500 6.500S73 63 71 63z"/><path class="f3" d="M12 78c0-9 11-14 26-14 14 0 22 2 37 0-2 13-14 24-31 25H28c-10-1-16-5-16-11z"/><path class="f4" d="M12 78c0-9 11-14 26-14 14 0 22 2 37 0-.5 3-1.500 5.500-3 8-14 2-22-2-34-2-13 0-22 4-22 13-2.500-1-4-3-4-5z"/><path class="l3" stroke-width="4" d="M15 72C5 68 2 78 6 83c2.500 3 6 3 9 2"/><path class="f2" d="M27 88h17l4 8H23z"/><ellipse class="f1" cx="38" cy="67" rx="7" ry="1.800"/>',
    // A branch of an olive tree in a jug
    branch:
      '<path class="l3" stroke-width="2" stroke-linecap="round" d="M38 62C36 44 40 26 52 8M38 50C32 38 26 30 16 25M39 40c6-6 12-9 22-10"/><g class="f4"><path d="M44 22c-9-1-14-6-15-12 8 0 14 4 15 12zM48 15c1-8 6-13 13-14 0 8-4 13-13 14zM30 38c-9 2-15 0-18-5 7-3 14-1 18 5zM41 33c-8-1-12-5-13-11 7 0 12 4 13 11zM52 34c7-4 14-3 18 1-5 5-12 5-18-1z"/></g><g class="f5"><path d="M46 21c6-6 13-7 19-4-4 6-11 8-19 4zM24 31c0-8 4-13 10-15 2 7-2 13-10 15zM20 27c-7-2-10-7-10-12 7 1 10 5 10 12zM48 33c1-7 6-11 12-11 0 7-5 11-12 11zM37 50c-8 0-13-3-15-9 8-1 13 3 15 9z"/></g><g class="f2"><circle cx="33" cy="45" r="2.600"/><circle cx="46" cy="37" r="2.600"/><circle cx="42" cy="28" r="2.400"/></g><path class="f3" d="M27 96c-8-5-10-14-8-23 1.300-6 5-8.500 8.500-10.500V57h21v5.500C52 64.500 55.700 67 57 73c2 9 0 18-8 23z"/><path class="f4" d="M27 96c-8-5-10-14-8-23 1.300-6 5-8.500 8.500-10.500V57H32v8c-4 2-7 5-8 10-1.500 8 0 16 5 21z"/><path class="f2" d="M25.500 55h25v4h-25z"/><path class="l5" stroke-width="1.400" d="M18.700 77h38.600M18.800 81h38.400"/>',
  };
  export type Thing = keyof typeof THINGS;
</script>

<script lang="ts">
  let { what }: { what: Thing } = $props();
</script>

<svg viewBox="0 0 80 96" width="75" height="90" aria-hidden="true">{@html THINGS[what]}</svg>

<style>
  svg {
    display: block;
    flex: none;
  }
</style>
