// daisyUI theme pair (SPEC §14): "system" removes data-theme so prefers-color-scheme decides.
import { MediaQuery } from 'svelte/reactivity';
import type { Theme } from '#lib/api/types/Theme';

class ThemeStore {
	current = $state<Theme>('system');
	#osDark = new MediaQuery('(prefers-color-scheme: dark)');
	/** The theme on screen, with "system" resolved. */
	mode = $derived<'light' | 'dark'>(
		this.current === 'system' ? (this.#osDark.current ? 'dark' : 'light') : this.current
	);

	apply(theme: Theme) {
		this.current = theme;
		if (typeof document === 'undefined') return;
		if (theme === 'system') delete document.documentElement.dataset.theme;
		else document.documentElement.dataset.theme = theme === 'dark' ? 'indigo-dark' : 'indigo';
	}
}

export const theme = new ThemeStore();
