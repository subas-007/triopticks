<script lang="ts">
	import { fromAction } from 'svelte/attachments';
	import { enhance } from '$app/forms';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import DetailView from '#lib/components/DetailView.svelte';
	import EmptyState from '#lib/components/EmptyState.svelte';
	import ErrorBanner from '#lib/components/ErrorBanner.svelte';
	import AutocompleteSelect from '#lib/components/fields/AutocompleteSelect.svelte';
	import RequirementTree, { type TreeNode } from '#lib/components/RequirementTree.svelte';
	import RiskMatrixGrid, { isDrawable, type MatrixDefinition } from '#lib/components/RiskMatrixGrid.svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { getModel, labelOf } from '#lib/utils/crud.ts';
	import type { Ref } from '#lib/types.ts';

	let { data, form } = $props();
	const def = $derived(getModel(data.urlModel)!);
	const members = $derived((data.obj.users as Ref[] | undefined) ?? []);
	const isSelf = $derived(data.urlModel === 'users' && data.obj.id === data.user.id);
	let toAdd = $state<string[]>([]);
	const usersDef = getModel('users')!;
	const treeNodes = $derived((data.tree?.children ?? []) as TreeNode[]);
	const groupNames = $derived(
		Object.fromEntries(
			((data.obj.implementation_groups_definition as { ref_id: string; name: string }[] | null) ?? []).map(
				(g) => [g.ref_id, g.name]
			)
		)
	);
	const matrix = $derived(data.obj.json_definition as MatrixDefinition | undefined);

	const done = (text: string) => () => {
		return async ({ result, update }: { result: { type: string }; update: () => Promise<void> }) => {
			if (result.type === 'success') toast.success(text);
			await update();
		};
	};
</script>

{#key data.obj.id}
	<DetailView urlModel={data.urlModel} obj={data.obj} choices={data.choices}>
		{#snippet actions()}
			{#if def.activation && data.obj.permissions?.change && !isSelf}
				<form
					method="POST"
					action={data.obj.is_active ? '?/deactivate' : '?/activate'}
					{@attach fromAction(enhance, () => done(m.updated()))}
				>
					<button type="submit" class="btn-secondary">
						{data.obj.is_active ? m.deactivate() : m.activate()}
					</button>
				</form>
			{/if}
		{/snippet}

		{#if form?.actionError}
			<ErrorBanner messages={form.actionError} />
		{/if}

		{#if def.tree}
			<section aria-labelledby="tree-heading" class="card">
				<h2 id="tree-heading" class="border-b border-border px-4 py-3 text-base font-semibold text-text">
					{m.tree_title()}
				</h2>
				{#if data.treeError}
					<div class="p-4">
						<ErrorBanner
							messages={data.treeError}
							onretry={() => goto(page.url.href, { refreshAll: true })}
						/>
					</div>
				{:else if treeNodes.length}
					<RequirementTree nodes={treeNodes} groups={groupNames} />
				{:else}
					<EmptyState title={m.empty_title({ name: m.tree_title().toLowerCase() })} body={m.tree_empty()} />
				{/if}
			</section>
		{/if}

		{#if def.matrix}
			<section aria-labelledby="matrix-heading" class="card">
				<h2 id="matrix-heading" class="border-b border-border px-4 py-3 text-base font-semibold text-text">
					{m.matrix_title()}
				</h2>
				{#if isDrawable(matrix)}
					<div class="pt-3"><RiskMatrixGrid definition={matrix} /></div>
				{:else}
					<p class="p-4 text-sm text-text-muted">{m.matrix_invalid()}</p>
				{/if}
			</section>
		{/if}

		{#if def.members}
			<section aria-labelledby="members-heading" class="card">
				<h2 id="members-heading" class="border-b border-border px-4 py-3 text-base font-semibold text-text">
					{m.members()}
				</h2>
				{#if members.length}
					<div class="overflow-x-auto">
						<table class="w-full text-left text-sm">
							<thead class="border-b border-border bg-page text-text-muted">
								<tr>
									<th scope="col" class="h-10 px-4 font-medium">{m.f_user()}</th>
									<th scope="col" class="h-10 px-4 text-right font-medium">
										<span class="sr-only">{m.actions()}</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{#each members as member (member.id)}
									<tr class="border-b border-border last:border-0">
										<td class="h-11 px-4 text-text">
											<a class="link" href="/users/{member.id}">{member.str}</a>
										</td>
										<td class="h-11 px-4 text-right">
											{#if data.obj.permissions?.change}
												<form
													method="POST"
													action="?/members"
													{@attach fromAction(enhance, () => done(m.updated()))}
												>
													<input type="hidden" name="remove" value={member.id} />
													<button
														type="submit"
														class="btn-ghost h-8 text-danger-text hover:text-danger-text"
														aria-label="{m.remove()} {member.str}"
													>
														{m.remove()}
													</button>
												</form>
											{/if}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{:else}
					<EmptyState
						title={m.empty_title({ name: m.members().toLowerCase() })}
						body={data.obj.permissions?.change ? m.members_empty_can_add() : m.empty_cannot_add()}
					/>
				{/if}
				{#if data.obj.permissions?.change}
					<form
						method="POST"
						action="?/members"
						class="flex flex-wrap items-end gap-3 border-t border-border p-4"
						{@attach fromAction(enhance, () => () => async ({ result, update }) => {
							if (result.type === 'success') {
								toast.success(m.updated());
								toAdd = [];
							}
							await update();
						})}
					>
						<div class="min-w-64 flex-1">
							<AutocompleteSelect
								name="add"
								label={m.add_member()}
								multiple
								bind:value={toAdd}
								endpoint="/fe-api/users/"
								toOption={(o) => ({ value: String(o.id), label: labelOf(usersDef, o) })}
							/>
						</div>
						<button type="submit" class="btn-primary" disabled={toAdd.length === 0}>{m.add_member()}</button>
					</form>
				{/if}
			</section>
		{/if}
	</DetailView>
{/key}
