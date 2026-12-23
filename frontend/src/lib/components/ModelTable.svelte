<script lang="ts">
	import { goto } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { getModel, labelOf, rowCan, type ColumnDef, type UrlModel } from '#lib/utils/crud.ts';
	import { formatValue, valueAt } from '#lib/utils/format.ts';
	import type { RiskLevel } from '#lib/utils/risk.ts';
	import RiskLevelChip from './RiskLevelChip.svelte';
	import type { ApiObject, Choice, Page } from '#lib/types.ts';
	import EmptyState from './EmptyState.svelte';
	import ErrorBanner from './ErrorBanner.svelte';
	import LoadingSkeleton from './LoadingSkeleton.svelte';
	import DeleteConfirmModal from './Modals/DeleteConfirmModal.svelte';

	/** The generic list (Spec §11.2): server search, filters, sort and pagination through the URL. */
	let {
		urlModel,
		rows,
		loadError,
		choices = {},
		filterOptions = {},
		permissions,
		canAdd,
		exportHref,
		ignoredFilters = [],
		onadd
	}: {
		urlModel: UrlModel;
		rows: Page<ApiObject> | null;
		loadError?: string | null;
		choices?: Record<string, Choice[]>;
		filterOptions?: Record<string, Choice[]>;
		permissions: Record<string, string[]>;
		canAdd: boolean;
		/** The current filtered list as CSV (FR-RPT-03). */
		exportHref: string;
		/** URL filters the server did not apply (a domain the user can't see): no chip for them. */
		ignoredFilters?: string[];
		onadd: () => void;
	} = $props();

	const def = $derived(getModel(urlModel)!);
	const params = $derived(page.url.searchParams);
	const limit = $derived(Number(params.get('limit') ?? 50) || 50);
	/** Page sizes offered (UAT-UI-06); a size set in the URL is kept in the list. */
	const PAGE_SIZES = $derived([...new Set([25, 50, 100, 200, limit])].sort((a, b) => a - b));
	const offset = $derived(Number(params.get('offset') ?? 0) || 0);
	const ordering = $derived(params.get('ordering') ?? def.defaultOrdering ?? '');
	const activeFilters = $derived(
		def.filters.filter((f) => params.get(f.field) && !ignoredFilters.includes(f.field))
	);
	const loading = $derived(navigating.to?.url.pathname === page.url.pathname);

	let search = $state(page.url.searchParams.get('search') ?? '');
	let timer: ReturnType<typeof setTimeout> | undefined;
	let deleting = $state<{ id: string; name: string } | null>(null);
	let deleteOpen = $state(false);

	function navigate(changes: Record<string, string | null>) {
		const url = new URL(page.url.href);
		for (const [key, value] of Object.entries(changes)) {
			if (value === null || value === '') url.searchParams.delete(key);
			else url.searchParams.set(key, value);
		}
		if (!('offset' in changes)) url.searchParams.delete('offset');
		void goto(url, { reset: false, replace: 'search' in changes });
	}

	/** Back to the whole list: every filter and the search (the empty state's way out, NFR-UX-01). */
	function clearAll() {
		search = '';
		navigate({ ...Object.fromEntries(def.filters.map((x) => [x.field, null])), search: null });
	}

	function onSearch() {
		clearTimeout(timer);
		timer = setTimeout(() => navigate({ search }), 300);
	}

	function sortState(key: string | undefined): 'ascending' | 'descending' | 'none' {
		if (!key) return 'none';
		if (ordering === key) return 'ascending';
		if (ordering === `-${key}`) return 'descending';
		return 'none';
	}

	function toggleSort(key: string) {
		navigate({ ordering: ordering === key ? `-${key}` : key });
	}

	function filterLabel(field: string, value: string): string {
		const f = def.filters.find((x) => x.field === field);
		if (f?.kind === 'bool') return value === 'true' ? m.yes() : m.no();
		const list = f?.kind === 'choice' ? choices[f.choices ?? ''] : filterOptions[field];
		return list?.find((c) => String(c.value) === value)?.label ?? value;
	}

	/** Where a row opens: its detail page, or the page that manages it (`openAt`). */
	function rowHref(row: ApiObject): string {
		return def.openAt ? def.openAt(row) : `/${urlModel}/${row.id}`;
	}

	/** A column whose `danger` flag is set on this row (e.g. an overdue ETA). */
	function flagged(col: ColumnDef, row: ApiObject): boolean {
		return Boolean(col.danger && row[col.danger.field]);
	}

	const from = $derived(rows && rows.count ? offset + 1 : 0);
	const to = $derived(rows ? Math.min(offset + rows.results.length, rows.count) : 0);
</script>

<section aria-label={def.plural()} class="card">
	<div class="flex flex-wrap items-end gap-3 border-b border-border p-4">
		{#if def.search}
			<div class="w-full sm:w-64">
				<label class="sr-only" for="list-search">{m.search_placeholder({ name: def.plural() })}</label>
				<input
					id="list-search"
					type="search"
					class="input"
					placeholder={m.search_placeholder({ name: def.plural() })}
					bind:value={search}
					oninput={onSearch}
				/>
			</div>
		{/if}
		{#each def.filters as filter (filter.field)}
			<div>
				<label class="sr-only" for="filter-{filter.field}">{m.filter_by({ name: filter.label() })}</label>
				<select
					id="filter-{filter.field}"
					class="input w-44"
					value={params.get(filter.field) ?? ''}
					onchange={(e) => navigate({ [filter.field]: e.currentTarget.value })}
				>
					<option value="">{filter.label()}</option>
					{#if filter.kind === 'bool'}
						<option value="true">{m.yes()}</option>
						<option value="false">{m.no()}</option>
					{:else}
						{#each (filter.kind === 'choice' ? choices[filter.choices ?? ''] : filterOptions[filter.field]) ?? [] as option (option.value)}
							<option value={option.value}>{option.label}</option>
						{/each}
					{/if}
				</select>
			</div>
		{/each}
		<div class="ml-auto flex items-center gap-2">
			{#if rows?.count}
				<a class="btn-secondary" href={exportHref} download>{m.export_csv()}</a>
			{/if}
			{#if canAdd}
				<button type="button" class="btn-primary" onclick={onadd}>
					{m.add_model({ name: def.singular() })}
				</button>
			{/if}
		</div>
		{#if activeFilters.length}
			<ul class="flex w-full flex-wrap items-center gap-2" aria-label={m.active_filters()}>
				{#each activeFilters as f (f.field)}
					<li
						class="inline-flex h-7 items-center gap-1 rounded-sm bg-primary-subtle px-2 text-sm text-primary-hover"
					>
						{f.label()}: {filterLabel(f.field, params.get(f.field) ?? '')}
						<button
							type="button"
							class="inline-flex size-6 cursor-pointer items-center justify-center rounded-sm hover:bg-surface"
							aria-label="{m.remove()} {f.label()}"
							onclick={() => navigate({ [f.field]: null })}
						>
							×
						</button>
					</li>
				{/each}
				<li>
					<button
						type="button"
						class="link text-sm"
						onclick={() => navigate(Object.fromEntries(def.filters.map((x) => [x.field, null])))}
					>
						{m.clear_filters()}
					</button>
				</li>
			</ul>
		{/if}
	</div>

	{#if loadError}
		<div class="p-4">
			<ErrorBanner messages={loadError} onretry={() => goto(page.url.href, { refreshAll: true })} />
		</div>
	{:else if loading || !rows}
		<LoadingSkeleton />
	{:else if rows.results.length === 0}
		{#if params.get('search') || activeFilters.length}
			<EmptyState title={m.empty_title({ name: def.plural().toLowerCase() })} body={m.empty_filtered()}>
				{#snippet action()}
					<button type="button" class="btn-secondary" onclick={clearAll}>{m.clear_filters()}</button>
				{/snippet}
			</EmptyState>
		{:else}
			<EmptyState
				title={m.empty_title({ name: def.plural().toLowerCase() })}
				body={canAdd ? m.empty_can_add() : m.empty_cannot_add()}
			>
				{#snippet action()}
					{#if canAdd}<button type="button" class="btn-primary" onclick={onadd}>
							{m.add_model({ name: def.singular() })}
						</button>{/if}
				{/snippet}
			</EmptyState>
		{/if}
	{:else}
		<div class="relative overflow-x-auto">
			<table class="w-full text-left text-sm">
				<thead class="border-b border-border bg-page text-text-muted">
					<tr>
						{#each def.columns as col (col.field)}
							<th
								scope="col"
								class="h-10 px-4 font-medium"
								aria-sort={col.sort ? sortState(col.sort) : undefined}
							>
								{#if col.sort}
									<button
										type="button"
										class="inline-flex cursor-pointer items-center gap-1 hover:text-text"
										onclick={() => toggleSort(col.sort ?? '')}
										aria-label={m.sort_by({ column: col.label() })}
									>
										{col.label()}
										<span aria-hidden="true">
											{sortState(col.sort) === 'ascending'
												? '↑'
												: sortState(col.sort) === 'descending'
													? '↓'
													: '↕'}
										</span>
									</button>
								{:else}
									{col.label()}
								{/if}
							</th>
						{/each}
						<th scope="col" class="h-10 px-4 text-right font-medium">
							<span class="sr-only">{m.actions()}</span>
						</th>
					</tr>
				</thead>
				<tbody>
					{#each rows.results as row (row.id)}
						<tr class="border-b border-border last:border-0 hover:bg-page">
							{#each def.columns as col, i (col.field)}
								<td class="h-11 px-4 {flagged(col, row) ? 'font-medium text-danger-text' : 'text-text'}">
									{#if i === 0}
										<a class="link font-medium" href={rowHref(row)}>
											{formatValue(col, valueAt(row, col.field), choices)}
										</a>
									{:else if col.kind === 'risk'}
										<RiskLevelChip level={valueAt(row, col.field) as RiskLevel | null} />
									{:else}
										{formatValue(col, valueAt(row, col.field), choices)}
									{/if}
									{#if flagged(col, row)}
										<span class="ml-1">({col.danger?.label()})</span>
									{/if}
								</td>
							{/each}
							<td class="h-11 px-4">
								<div class="flex justify-end gap-1">
									<a
										class="btn-ghost h-8"
										href={rowHref(row)}
										aria-label="{def.openAt ? m.asg_open() : m.view()} {labelOf(def, row)}"
									>
										{def.openAt ? m.asg_open() : m.view()}
									</a>
									{#if rowCan(def, row, 'change', permissions)}
										<a
											class="btn-ghost h-8"
											href="/{urlModel}/{row.id}/edit"
											aria-label="{m.edit()} {labelOf(def, row)}"
										>
											{m.edit()}
										</a>
									{/if}
									{#if rowCan(def, row, 'delete', permissions)}
										<button
											type="button"
											class="btn-ghost h-8 text-danger-text hover:text-danger-text"
											aria-label="{m.action_delete()} {labelOf(def, row)}"
											onclick={() => {
												deleting = { id: row.id, name: labelOf(def, row) };
												deleteOpen = true;
											}}
										>
											{m.action_delete()}
										</button>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="flex items-center justify-end gap-3 border-t border-border px-4 py-3 text-sm text-text-muted">
			<label for="list-limit">{m.rows_per_page()}</label>
			<select
				id="list-limit"
				class="input h-8 w-20"
				value={String(limit)}
				onchange={(e) => navigate({ limit: e.currentTarget.value })}
			>
				{#each PAGE_SIZES as size (size)}
					<option value={String(size)}>{size}</option>
				{/each}
			</select>
			<span>{m.page_of({ from, to, count: rows.count })}</span>
			<button
				type="button"
				class="btn-secondary h-8"
				disabled={offset === 0}
				onclick={() => navigate({ offset: String(Math.max(0, offset - limit)) })}
			>
				{m.previous()}
			</button>
			<button
				type="button"
				class="btn-secondary h-8"
				disabled={offset + limit >= rows.count}
				onclick={() => navigate({ offset: String(offset + limit) })}
			>
				{m.next()}
			</button>
		</div>
	{/if}
</section>

{#if deleting}
	<DeleteConfirmModal
		bind:open={deleteOpen}
		endpoint={def.endpoint}
		id={deleting.id}
		name={deleting.name}
		confirmByName={def.confirmByName}
	/>
{/if}
