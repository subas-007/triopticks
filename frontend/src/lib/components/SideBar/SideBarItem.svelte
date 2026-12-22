<script lang="ts">
	import { isCurrent, type NavItem } from '#lib/utils/navData.ts';
	import Self from './SideBarItem.svelte';

	let { item, pathname, depth = 0 }: { item: NavItem; pathname: string; depth?: number } = $props();
	// A parent is never the current page itself; its children are.
	const current = $derived(!item.children && isCurrent(item.href, pathname));
</script>

<li>
	{#if item.children}
		<span class="flex h-9 items-center px-3 text-sm font-medium text-text">{item.label()}</span>
		<ul class="ml-3 flex flex-col gap-1 border-l border-border pl-2">
			{#each item.children as child (child.href)}
				<Self item={child} {pathname} depth={depth + 1} />
			{/each}
		</ul>
	{:else}
		<a
			href={item.href}
			aria-current={current ? 'page' : undefined}
			class={[
				'flex h-9 items-center rounded-md px-3 text-sm font-medium transition-colors',
				current ? 'bg-primary-subtle text-primary-hover' : 'text-text-muted hover:bg-page hover:text-text'
			]}
		>
			{item.label()}
		</a>
	{/if}
</li>
