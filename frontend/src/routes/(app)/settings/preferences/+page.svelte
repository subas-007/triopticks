<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import ErrorBanner from '#lib/components/ErrorBanner.svelte';
	import Select from '#lib/components/fields/Select.svelte';

	let { data, form } = $props();
	// svelte-ignore state_referenced_locally
	let theme = $state(data.theme);
	// svelte-ignore state_referenced_locally
	let lang = $state(data.lang);
	const themes = $derived([
		{ value: 'light', label: m.theme_light() },
		{ value: 'dark', label: m.theme_dark() },
		{ value: 'system', label: m.theme_system() }
	]);
	const languages = [
		{ value: 'en', label: 'English' },
		{ value: 'fr', label: 'Français' }
	];
</script>

<!-- A full post: the page reloads in the chosen theme and language. -->
<section class="card max-w-2xl p-6">
	<form method="POST" class="flex flex-col gap-4">
		{#if form?.error}<ErrorBanner messages={form.error} />{/if}
		{#if form?.saved}<p role="status" class="text-sm text-low-fg dark:text-low-bg">
				{m.preferences_saved()}
			</p>{/if}
		<Select name="theme" label={m.theme()} required options={themes} bind:value={theme} />
		<Select name="lang" label={m.language()} required options={languages} bind:value={lang} />
		<div class="flex justify-end">
			<button type="submit" class="btn-primary">{m.save()}</button>
		</div>
	</form>
</section>
