<script lang="ts">
	import '../app.css';
	import { Toaster } from 'svelte-sonner';

	let { children } = $props();
</script>

<svelte:head>
	<title>Triopticks</title>
</svelte:head>

{@render children()}
<Toaster position="bottom-right" richColors closeButton />
