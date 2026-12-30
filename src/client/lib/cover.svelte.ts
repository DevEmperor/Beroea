/**
 * The large picture at the top of a page (components/Cover.svelte). On a phone the header of the app lies on
 * it, so the header has to know how far it reaches and which tone it has at its upper edge.
 */
export const cover = $state<{ height: number; tone: number | 'g' }>({ height: 0, tone: 1 });
