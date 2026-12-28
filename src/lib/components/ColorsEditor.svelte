<script lang="ts">
	// Settings → Appearance: the accent hue for both themes, and exact colours for the theme on
	// screen. A colour that would make text unreadable is refused.
	import type { Settings } from '#lib/api';
	import { DEFAULT_HUE, parseHex, PRESETS, presetOf, problem, shown, type Part } from '#lib/colors';
	import { theme } from '#lib/theme.svelte';

	let { settings = $bindable() }: { settings: Settings } = $props();

	const PARTS: [Part, string][] = [
		['background', 'Background'],
		['panel', 'Panels'],
		['accent', 'Accent']
	];
	const colors = $derived(settings.colors[theme.mode]);
	let error = $state('');

	const preset = $derived(presetOf(settings.colors, settings.accent_hue));

	function use(colors: Settings['colors']) {
		settings.colors = structuredClone(colors);
		settings.accent_hue = DEFAULT_HUE;
		error = '';
	}

	function pick(part: Part, input: HTMLInputElement) {
		const hex = parseHex(input.value);
		error = hex
			? (problem({ ...colors, [part]: hex }, theme.mode, settings.accent_hue) ?? '')
			: 'Use a hex colour, like #1b1917.';
		if (hex && !error) settings.colors[theme.mode][part] = hex;
		input.value = shown(settings.colors[theme.mode], theme.mode, part, settings.accent_hue);
	}

	function reset(part: Part) {
		error = problem({ ...colors, [part]: null }, theme.mode, settings.accent_hue) ?? '';
		if (!error) settings.colors[theme.mode][part] = null;
	}
</script>

<div class="flex flex-col items-start gap-1">
	<span class="label-text">Colours</span>
	<div class="segmented" role="radiogroup" aria-label="Colours">
		{#each PRESETS as p (p.name)}
			<button
				type="button"
				role="radio"
				aria-checked={preset === p.name}
				onclick={() => use(p.colors)}>{p.name}</button
			>
		{/each}
	</div>
</div>
<div class="flex flex-col items-start gap-1">
	<span class="label-text">Accent colour</span>
	<div class="flex items-center gap-3">
		<input
			type="range"
			min="0"
			max="359"
			class="hue-range range w-72 range-primary [--range-fill:0]"
			aria-label="Accent hue"
			bind:value={settings.accent_hue}
			oninput={() => (settings.colors.light.accent = settings.colors.dark.accent = null)}
		/>
		<button
			type="button"
			class="btn btn-ghost btn-sm"
			disabled={settings.accent_hue === DEFAULT_HUE}
			onclick={() => (settings.accent_hue = DEFAULT_HUE)}>Reset</button
		>
	</div>
</div>
<fieldset class="flex flex-col items-start gap-2">
	<legend class="label-text mb-2">Exact colours, {theme.mode} theme</legend>
	{#each PARTS as [part, label] (part)}
		{@const value = shown(colors, theme.mode, part, settings.accent_hue)}
		<div class="flex items-center gap-3">
			<span class="w-24 text-sm">{label}</span>
			<input
				type="color"
				class="h-9 w-12 cursor-pointer rounded-field border border-(--hairline-strong)"
				aria-label="Pick {label.toLowerCase()} colour"
				{value}
				onchange={(e) => pick(part, e.currentTarget)}
			/>
			<input
				type="text"
				class="input w-28 font-mono"
				aria-label="{label} hex colour"
				spellcheck="false"
				{value}
				onchange={(e) => pick(part, e.currentTarget)}
			/>
			<button
				type="button"
				class="btn btn-ghost btn-sm"
				disabled={!colors[part]}
				aria-label="Reset {label.toLowerCase()}"
				onclick={() => reset(part)}>Reset</button
			>
		</div>
	{/each}
	<p class="text-sm text-error" role="alert">{error}</p>
</fieldset>
