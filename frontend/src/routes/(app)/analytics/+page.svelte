<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { holdsAnywhere } from '#lib/utils/crud.ts';

	let { data } = $props();
	const canAddUser = $derived(holdsAnywhere(data.user.permissions, 'add_user'));
</script>

<div class="flex max-w-3xl flex-col gap-6">
	<section class="card p-6">
		<h2 class="text-lg font-semibold text-text">
			{m.dashboard_welcome({ name: data.user.first_name || data.user.email })}
		</h2>
		<p class="mt-1 text-sm text-text-muted">{m.dashboard_body()}</p>
	</section>

	{#if canAddUser}
		<section aria-labelledby="next-step" class={['card p-6', data.welcome && 'border-primary']}>
			<h2 id="next-step" class="text-base font-semibold text-text">{m.next_step_title()}</h2>
			<p class="mt-1 text-sm text-text-muted">{m.next_step_body()}</p>
			<a class="btn-primary mt-4" href="/users">{m.next_step_action()}</a>
		</section>
	{/if}
</div>
