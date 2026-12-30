import type { Component } from 'svelte';

/** A part of the app that only few people need: it is loaded the first time it is shown, and then stays. */
export function lazy<P extends Record<string, unknown>>(load: () => Promise<{ default: Component<P> }>) {
  let view = $state.raw<Component<P> | null>(null);
  let failed = $state(false);
  let asked = false;
  function ask() {
    asked = true;
    failed = false;
    load().then(
      (m) => (view = m.default),
      () => {
        // Without a connection. The next one who asks tries again.
        asked = false;
        failed = true;
      },
    );
  }
  return {
    ask: () => void (view || asked || ask()),
    get view() {
      return view;
    },
    get failed() {
      return failed;
    },
  };
}
export type LazyPart<P extends Record<string, unknown>> = ReturnType<typeof lazy<P>>;

export const Admin = lazy(() => import('../views/Admin.svelte'));
export const AdminUserSheet = lazy(() => import('../components/AdminUserSheet.svelte'));
export const AdminGroupSheet = lazy(() => import('../components/AdminGroupSheet.svelte'));
export const LibraryView = lazy(() => import('../views/Library.svelte'));
export const LibraryPart = lazy(() => import('../views/LibraryPart.svelte'));
export const LibraryCard = lazy(() => import('../components/LibraryCard.svelte'));
export const LibraryContents = lazy(() => import('../components/LibraryContents.svelte'));
