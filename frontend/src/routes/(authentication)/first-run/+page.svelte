<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import AdminStep from './AdminStep.svelte';
	import DomainStep from './DomainStep.svelte';

	let { data } = $props();
	const titles = $derived([m.first_run_admin(), m.first_run_domain(), m.first_run_demo()]);
	const hints = $derived([m.first_run_admin_hint(), m.first_run_domain_hint(), m.first_run_demo_hint()]);
</script>

<svelte:head><title>{m.first_run_title()} · {m.product_name()}</title></svelte:head>

{#if !data.available}
	<h2 class="text-xl font-semibold text-text">{m.first_run_title()}</h2>
	<p class="mt-2 text-sm text-text-muted">{m.first_run_unavailable()}</p>
	<a class="btn-primary mt-6 w-full" href="/login">{m.sign_in()}</a>
{:else}
	<p class="text-sm font-medium text-text-muted">{m.first_run_step({ current: data.step, total: 3 })}</p>
	<h2 class="mt-1 text-xl font-semibold text-text">{titles[data.step - 1]}</h2>
	<p class="mt-1 mb-6 text-sm text-text-muted">{hints[data.step - 1]}</p>

	{#if data.step === 1 && data.admin}
		<AdminStep data={data.admin} />
	{:else if data.step === 2 && data.domain}
		<DomainStep data={data.domain} />
	{:else}
		<!-- Demo data: parked until its endpoint (WBS 3.6); only Skip is offered. -->
		<a class="btn-primary w-full" href="/analytics?welcome=1">{m.skip()}</a>
	{/if}
{/if}
