<script lang="ts">
	import { DropdownMenu } from 'bits-ui';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, setLocale, locales } from '#lib/paraglide/runtime.js';
	import type { Crumb, CurrentUser, Lang, Ref, Theme } from '#lib/types.ts';
	import Breadcrumbs from './Breadcrumbs.svelte';

	let {
		title,
		crumbs,
		user,
		theme,
		domains,
		onmenu
	}: {
		title: string;
		crumbs: Crumb[];
		user: CurrentUser;
		theme: Theme;
		domains: Ref[];
		onmenu: () => void;
	} = $props();

	let chosen = $state<Theme | null>(null);
	const activeTheme = $derived(chosen ?? theme);
	let logoutForm: HTMLFormElement | undefined = $state();
	const folder = $derived(page.url.searchParams.get('folder') ?? '');
	const themeOptions = $derived<[Theme, string][]>([
		['light', m.theme_light()],
		['dark', m.theme_dark()],
		['system', m.theme_system()]
	]);
	const LANG_NAMES: Record<string, string> = { en: 'English', fr: 'Français' };

	async function savePreference(prefs: Partial<{ theme: Theme; lang: Lang }>) {
		await fetch('/fe-api/iam/current-user/', {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ preferences: prefs })
		}).catch(() => undefined);
	}

	function chooseTheme(value: string) {
		const next = value as Theme;
		document.documentElement.classList.remove('light', 'dark', 'system');
		document.documentElement.classList.add(next);
		document.cookie = `theme=${next}; path=/; max-age=31536000; samesite=lax`;
		chosen = next;
		void savePreference({ theme: next });
	}

	async function chooseLang(value: string) {
		await savePreference({ lang: value as Lang });
		setLocale(value as Lang);
	}

	function chooseDomain(event: Event) {
		const value = (event.currentTarget as HTMLSelectElement).value;
		const url = new URL(page.url.href);
		if (value) url.searchParams.set('folder', value);
		else url.searchParams.delete('folder');
		url.searchParams.delete('offset');
		void goto(url, { reset: false });
	}
</script>

<header class="flex min-h-14 items-center gap-3 border-b border-border bg-surface px-4">
	<button type="button" class="btn-ghost lg:hidden" aria-label={m.nav_open()} onclick={onmenu}>
		<svg aria-hidden="true" viewBox="0 0 24 24" class="size-5 fill-none stroke-current stroke-2">
			<path d="M4 6h16M4 12h16M4 18h16" />
		</svg>
	</button>

	<div class="flex min-w-0 flex-1 flex-col justify-center py-2">
		<Breadcrumbs items={crumbs} />
		<h1 class="truncate text-lg font-semibold text-text">{title}</h1>
	</div>

	{#if domains.length > 1}
		<label class="hidden items-center gap-2 text-sm text-text-muted md:flex">
			{m.domain_switcher()}
			<select class="input h-8 w-44" value={folder} onchange={chooseDomain}>
				<option value="">{m.all_domains()}</option>
				{#each domains as d (d.id)}
					<option value={d.id}>{d.str}</option>
				{/each}
			</select>
		</label>
	{/if}

	<DropdownMenu.Root>
		<DropdownMenu.Trigger class="btn-ghost h-9 gap-2" aria-label={m.user_menu()}>
			<span
				aria-hidden="true"
				class="flex size-7 items-center justify-center rounded-full bg-primary-subtle text-xs font-semibold text-primary-hover"
			>
				{(user.first_name[0] ?? user.email[0] ?? '?').toUpperCase()}
			</span>
			<span class="hidden max-w-40 truncate text-sm text-text sm:inline">
				{user.first_name || user.email}
			</span>
		</DropdownMenu.Trigger>
		<DropdownMenu.Portal>
			<DropdownMenu.Content
				align="end"
				sideOffset={4}
				class="z-50 w-64 rounded-lg border border-border bg-surface p-1 text-sm text-text shadow-lg"
			>
				<div class="px-3 py-2">
					<p class="font-medium">{`${user.first_name} ${user.last_name}`.trim() || user.email}</p>
					<p class="truncate text-text-muted">{user.email}</p>
				</div>
				<DropdownMenu.Separator class="my-1 h-px bg-border" />
				<DropdownMenu.Item class="menu-item" onSelect={() => goto('/settings/preferences')}>
					{m.preferences()}
				</DropdownMenu.Item>
				<DropdownMenu.Item class="menu-item" onSelect={() => goto('/settings/password')}>
					{m.change_password()}
				</DropdownMenu.Item>
				<DropdownMenu.Item class="menu-item" onSelect={() => goto('/settings/tokens')}>
					{m.access_tokens()}
				</DropdownMenu.Item>
				<DropdownMenu.Separator class="my-1 h-px bg-border" />
				<DropdownMenu.RadioGroup value={activeTheme} onValueChange={chooseTheme}>
					<DropdownMenu.GroupHeading class="px-3 py-1 text-xs font-semibold text-text-muted">
						{m.theme()}
					</DropdownMenu.GroupHeading>
					{#each themeOptions as [value, label] (value)}
						<DropdownMenu.RadioItem class="menu-item" {value}>
							{#snippet children({ checked })}
								<span class="w-4" aria-hidden="true">{checked ? '✓' : ''}</span>{label}
							{/snippet}
						</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>
				<DropdownMenu.Separator class="my-1 h-px bg-border" />
				<DropdownMenu.RadioGroup value={getLocale()} onValueChange={chooseLang}>
					<DropdownMenu.GroupHeading class="px-3 py-1 text-xs font-semibold text-text-muted">
						{m.language()}
					</DropdownMenu.GroupHeading>
					{#each locales as value (value)}
						<DropdownMenu.RadioItem class="menu-item" {value}>
							{#snippet children({ checked })}
								<span class="w-4" aria-hidden="true">{checked ? '✓' : ''}</span>{LANG_NAMES[value] ?? value}
							{/snippet}
						</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>
				<DropdownMenu.Separator class="my-1 h-px bg-border" />
				<DropdownMenu.Item class="menu-item" onSelect={() => logoutForm?.requestSubmit()}>
					{m.log_out()}
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Portal>
	</DropdownMenu.Root>
	<form bind:this={logoutForm} method="POST" action="/logout" class="hidden"></form>
</header>
