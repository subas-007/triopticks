<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import type { NavGroup, NavItem } from '#lib/utils/navData.ts';
	import SideBarItem from './SideBarItem.svelte';

	/** Group names are labels, not headings: the page h1 stays the first heading. docs/12 order: groups top to bottom, Administration pinned to the bottom, then the footer. */
	let {
		groups,
		footer,
		pathname,
		idPrefix = 'nav'
	}: { groups: NavGroup[]; footer: NavItem[]; pathname: string; idPrefix?: string } = $props();
	const top = $derived(groups.filter((g) => !g.pinned));
	const pinned = $derived(groups.filter((g) => g.pinned));
</script>

<nav aria-label={m.nav_main()} class="flex h-full flex-col bg-surface">
	<a href="/analytics" class="flex h-14 shrink-0 items-center gap-2 border-b border-border px-4">
		<svg aria-hidden="true" viewBox="0 0 24 24" class="size-6">
			<path d="M12 3 21 19H3Z" class="fill-accent-teal" />
			<circle cx="12" cy="14" r="3" class="fill-accent-amber" />
		</svg>
		<span class="font-heading text-lg font-semibold text-text">{m.product_name()}</span>
	</a>

	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-4">
		{#each top as group (group.id)}
			<section aria-labelledby="{idPrefix}-{group.id}" class="mb-4">
				<span
					id="{idPrefix}-{group.id}"
					class="mb-1 block px-3 text-xs font-semibold tracking-wide text-text-muted uppercase"
				>
					{group.label()}
				</span>
				<ul class="flex flex-col gap-1">
					{#each group.items as item (item.href + item.label())}
						<SideBarItem {item} {pathname} />
					{/each}
				</ul>
			</section>
		{/each}

		{#each pinned as group (group.id)}
			<section aria-labelledby="{idPrefix}-{group.id}" class="mt-auto pt-4">
				<span
					id="{idPrefix}-{group.id}"
					class="mb-1 block px-3 text-xs font-semibold tracking-wide text-text-muted uppercase"
				>
					{group.label()}
				</span>
				<ul class="flex flex-col gap-1">
					{#each group.items as item (item.href + item.label())}
						<SideBarItem {item} {pathname} />
					{/each}
				</ul>
			</section>
		{/each}
	</div>

	<ul class="flex shrink-0 flex-col gap-1 border-t border-border px-3 py-3">
		{#each footer as item (item.href)}
			<SideBarItem {item} {pathname} />
		{/each}
	</ul>
</nav>
