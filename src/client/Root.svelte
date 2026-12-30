<script lang="ts">
  import App from './App.svelte';
  import Broken from './components/Broken.svelte';
</script>

<!-- The last net: an error in the frame of the app itself. Pages and sheets have nets of their own in App. -->
<svelte:boundary onerror={(e) => console.error(e)}>
  <App />
  {#snippet failed(_, reset)}<main class="plain"><Broken {reset} whole /></main>{/snippet}
</svelte:boundary>
