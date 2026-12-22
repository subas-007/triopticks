<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import { formatDate } from '#lib/utils/format.ts';

	let { data } = $props();
	const LIMIT = 50;
	const from = $derived(data.page.count ? data.offset + 1 : 0);
	const to = $derived(Math.min(data.offset + data.page.results.length, data.page.count));

	function changesText(changes: unknown): string {
		let parsed = changes;
		if (typeof changes === 'string') {
			try {
				parsed = JSON.parse(changes);
			} catch {
				return changes;
			}
		}
		if (!parsed || typeof parsed !== 'object') return m.none();
		return Object.keys(parsed).join(', ') || m.none();
	}
	const href = (offset: number) => `?offset=${Math.max(0, offset)}`;
</script>

<section aria-label={m.audit_log_title()} class="card">
	{#if data.page.results.length === 0}
		<EmptyState
			title={m.empty_title({ name: m.audit_log_title().toLowerCase() })}
			body={m.empty_cannot_add()}
		/>
	{:else}
		<div class="overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead class="border-b border-border bg-page text-text-muted">
					<tr>
						<th scope="col" class="h-10 px-4 font-medium">{m.audit_when()}</th>
						<th scope="col" class="h-10 px-4 font-medium">{m.audit_actor()}</th>
						<th scope="col" class="h-10 px-4 font-medium">{m.audit_action()}</th>
						<th scope="col" class="h-10 px-4 font-medium">{m.audit_object()}</th>
						<th scope="col" class="h-10 px-4 font-medium">{m.audit_changes()}</th>
					</tr>
				</thead>
				<tbody>
					{#each data.page.results as entry (entry.id)}
						<tr class="border-b border-border last:border-0">
							<td class="h-11 px-4 whitespace-nowrap text-text">{formatDate(entry.timestamp)}</td>
							<td class="h-11 px-4 text-text">{entry.actor?.str ?? m.audit_system()}</td>
							<td class="h-11 px-4 text-text">{entry.action}</td>
							<td class="h-11 px-4 text-text">
								<span class="text-text-muted">{entry.model}</span> · {entry.object_repr}
							</td>
							<td class="h-11 px-4 text-text-muted">{changesText(entry.changes)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<nav
			aria-label={m.pagination()}
			class="flex items-center justify-end gap-3 border-t border-border px-4 py-3 text-sm text-text-muted"
		>
			<span>{m.page_of({ from, to, count: data.page.count })}</span>
			{#if data.offset > 0}
				<a class="btn-secondary h-8" href={href(data.offset - LIMIT)}>{m.previous()}</a>
			{/if}
			{#if data.offset + LIMIT < data.page.count}
				<a class="btn-secondary h-8" href={href(data.offset + LIMIT)}>{m.next()}</a>
			{/if}
		</nav>
	{/if}
</section>
