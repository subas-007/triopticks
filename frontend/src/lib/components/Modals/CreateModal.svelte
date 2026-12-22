<script lang="ts">
	import type { SuperValidated } from 'sveltekit-superforms';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages.js';
	import { getModel, type UrlModel } from '#lib/utils/crud.ts';
	import type { Choice } from '#lib/types.ts';
	import ModelForm from '../ModelForm.svelte';
	import ModalFrame from './ModalFrame.svelte';

	let {
		open = $bindable(false),
		urlModel,
		data,
		choices,
		permissionOptions
	}: {
		open?: boolean;
		urlModel: UrlModel;
		data: SuperValidated<Record<string, unknown>, { type: 'success' | 'error'; text: string; id?: string }>;
		choices?: Record<string, Choice[]>;
		permissionOptions?: Choice[];
	} = $props();
	const def = $derived(getModel(urlModel)!);
</script>

<ModalFrame bind:open title={m.add_model({ name: def.singular() })}>
	{#key urlModel}
		<ModelForm
			{urlModel}
			mode="create"
			{data}
			action="?/create"
			{choices}
			{permissionOptions}
			oncancel={() => (open = false)}
			onsaved={(msg) => {
				open = false;
				toast.success(msg.text);
			}}
		/>
	{/key}
</ModalFrame>
