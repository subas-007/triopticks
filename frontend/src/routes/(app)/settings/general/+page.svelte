<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { superForm } from 'sveltekit-superforms';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import ErrorBanner from '#lib/components/ErrorBanner.svelte';
	import Select from '#lib/components/fields/Select.svelte';
	import TextField from '#lib/components/fields/TextField.svelte';

	let { data } = $props();
	// svelte-ignore state_referenced_locally
	const { form, errors, message, enhance, submitting } = superForm(data.form, {
		resetForm: false,
		onUpdated({ form: f }) {
			if (f.message?.type === 'success') toast.success(f.message.text);
		}
	});
	const languages = [
		{ value: 'en', label: 'English' },
		{ value: 'fr', label: 'Français' }
	];
</script>

<section class="card max-w-2xl p-6">
	<form method="POST" {@attach fromAction(enhance)} novalidate class="flex flex-col gap-4">
		{#if $message?.type === 'error'}<ErrorBanner messages={$message.text} />{/if}
		<fieldset disabled={!data.canChange} class="flex flex-col gap-4">
			<TextField
				name="currency"
				label={m.settings_currency()}
				required
				bind:value={$form.currency}
				errors={$errors.currency}
				maxlength={5}
			/>
			<Select
				name="default_language"
				label={m.settings_default_language()}
				required
				options={languages}
				bind:value={$form.default_language}
				errors={$errors.default_language}
			/>
			<TextField
				name="security_objective_scale"
				label={m.settings_scale()}
				required
				bind:value={$form.security_objective_scale}
				errors={$errors.security_objective_scale}
			/>
		</fieldset>
		{#if data.canChange}
			<div class="flex justify-end">
				<button type="submit" class="btn-primary" disabled={$submitting}>
					{$submitting ? m.saving() : m.save()}
				</button>
			</div>
		{/if}
	</form>
</section>
