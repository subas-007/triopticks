<script lang="ts">
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';

	// Readable 403 / 404 / 500 (Spec §11.1); never a stack trace.
	const status = $derived(page.status);
	const title = $derived(
		status === 403 || status === 401
			? m.error_403_title()
			: status === 404
				? m.error_404_title()
				: m.error_500_title()
	);
	const body = $derived(
		status === 403 || status === 401
			? m.error_403_body()
			: status === 404
				? m.error_404_body()
				: m.error_500_body()
	);
</script>

<svelte:head><title>{title} · {m.product_name()}</title></svelte:head>

<main id="content" class="flex min-h-screen items-center justify-center bg-page p-6">
	<div class="card w-full max-w-md p-8 text-center">
		<p class="text-sm font-semibold text-text-muted">{status}</p>
		<h1 class="mt-2 text-2xl font-semibold text-text">{title}</h1>
		<p class="mt-2 text-sm text-text-muted">{body}</p>
		<a class="btn-primary mt-6" href="/">{m.back_home()}</a>
	</div>
</main>
