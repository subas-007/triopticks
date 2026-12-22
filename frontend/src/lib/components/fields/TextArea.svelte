<script lang="ts">
	import FieldShell from './FieldShell.svelte';

	let {
		name,
		label,
		value = $bindable(''),
		errors,
		hint,
		required = false
	}: {
		name: string;
		label: string;
		value?: unknown;
		errors?: string[] | null;
		hint?: string;
		required?: boolean;
	} = $props();
	const id = $derived(`f-${name}`);
</script>

<FieldShell {id} {label} {required} {hint} {errors}>
	{#snippet children({ describedBy, invalid })}
		<textarea
			{id}
			{name}
			rows="4"
			class="input h-auto py-2"
			bind:value
			aria-required={required || undefined}
			aria-invalid={invalid || undefined}
			aria-describedby={describedBy}></textarea>
	{/snippet}
</FieldShell>
