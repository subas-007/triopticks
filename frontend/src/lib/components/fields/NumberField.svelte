<script lang="ts">
	import FieldShell from './FieldShell.svelte';

	let {
		name,
		label,
		value = $bindable(),
		errors,
		hint,
		required = false,
		min,
		max
	}: {
		name: string;
		label: string;
		value?: number;
		errors?: string[] | null;
		hint?: string;
		required?: boolean;
		min?: number;
		max?: number;
	} = $props();
	const id = $derived(`f-${name}`);
</script>

<FieldShell {id} {label} {required} {hint} {errors}>
	{#snippet children({ describedBy, invalid })}
		<input
			{id}
			{name}
			type="number"
			inputmode="numeric"
			class="input"
			{min}
			{max}
			bind:value
			aria-required={required || undefined}
			aria-invalid={invalid || undefined}
			aria-describedby={describedBy}
		/>
	{/snippet}
</FieldShell>
