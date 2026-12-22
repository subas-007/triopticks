<script lang="ts">
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import { getModel, labelOf, type UrlModel } from '#lib/utils/crud.ts';
	import { formatValue, valueAt } from '#lib/utils/format.ts';
	import type { RiskLevel } from '#lib/utils/risk.ts';
	import RiskLevelChip from './RiskLevelChip.svelte';
	import type { ApiObject, Choice } from '#lib/types.ts';
	import DeleteConfirmModal from './Modals/DeleteConfirmModal.svelte';

	/** The generic detail (Spec §11.2): fields by registry; Edit/Delete only with the object's rights. */
	let {
		urlModel,
		obj,
		choices = {},
		actions,
		children
	}: {
		urlModel: UrlModel;
		obj: ApiObject;
		choices?: Record<string, Choice[]>;
		/** Extra buttons beside Edit/Delete (e.g. deactivate). */
		actions?: Snippet;
		/** Related tables below the fields. */
		children?: Snippet;
	} = $props();

	const def = $derived(getModel(urlModel)!);
	const name = $derived(labelOf(def, obj));
	let deleteOpen = $state(false);
</script>

<div class="flex flex-col gap-6">
	<section aria-labelledby="detail-heading" class="card">
		<div class="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
			<h2 id="detail-heading" class="flex-1 text-base font-semibold text-text">{m.detail_fields()}</h2>
			{@render actions?.()}
			{#if obj.permissions?.change}
				<a class="btn-secondary" href="/{urlModel}/{obj.id}/edit">{m.edit()}</a>
			{/if}
			{#if obj.permissions?.delete}
				<button type="button" class="btn-danger" onclick={() => (deleteOpen = true)}>
					{m.action_delete()}
				</button>
			{/if}
		</div>
		<dl class="grid grid-cols-1 gap-x-6 gap-y-4 p-4 sm:grid-cols-[12rem_1fr]">
			{#each def.detail as col (col.field)}
				<dt class="text-sm font-medium text-text-muted">{col.label()}</dt>
				<dd
					class="text-sm break-words whitespace-pre-line {col.danger && obj[col.danger.field]
						? 'font-medium text-danger-text'
						: 'text-text'}"
				>
					{#if col.kind === 'link' && typeof obj[col.field] === 'string' && obj[col.field]}
						<a class="link" href={String(obj[col.field])} target="_blank" rel="noopener noreferrer">
							{obj[col.field]}
						</a>
					{:else if col.kind === 'risk'}
						<RiskLevelChip level={valueAt(obj, col.field) as RiskLevel | null} />
					{:else}
						{formatValue(col, valueAt(obj, col.field), choices)}
					{/if}
					{#if col.danger && obj[col.danger.field]}
						<span class="ml-1">({col.danger.label()})</span>
					{/if}
				</dd>
			{/each}
		</dl>
	</section>

	{@render children?.()}
</div>

<DeleteConfirmModal
	bind:open={deleteOpen}
	endpoint={def.endpoint}
	id={obj.id}
	{name}
	confirmByName={def.confirmByName}
	ondeleted={() => goto(`/${urlModel}`)}
/>
