<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';

	let { children } = $props();
</script>

<main id="content" class="flex min-h-screen flex-col items-center justify-center bg-page px-4 py-12">
	<div class="mb-6 flex items-center gap-2">
		<svg aria-hidden="true" viewBox="0 0 24 24" class="size-8">
			<path d="M12 3 21 19H3Z" class="fill-accent-teal" />
			<circle cx="12" cy="14" r="3" class="fill-accent-amber" />
		</svg>
		<span class="font-heading text-2xl font-semibold text-text">{m.product_name()}</span>
	</div>
	<div class="card w-full max-w-md p-8">
		{@render children()}
	</div>
</main>
