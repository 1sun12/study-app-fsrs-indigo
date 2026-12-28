// The colours the user can set (Settings → Appearance) and everything that follows from them.
import type { ColorSettings } from '#lib/api/types/ColorSettings';
import type { ThemeColors } from '#lib/api/types/ThemeColors';

export type Mode = 'light' | 'dark';
export type Part = keyof ThemeColors;

/** The theme's own colours as OKLCH, the same values as layout.css (colors.test.ts compares). */
export const THEME: Record<Mode, Record<Part | 'text', [number, number, number]>> = {
	light: {
		background: [0.954, 0.011, 275],
		panel: [0.994, 0.003, 275],
		text: [0.26, 0.035, 275],
		accent: [0.51, 0.21, 277]
	},
	dark: {
		background: [0.195, 0.02, 277],
		panel: [0.24, 0.022, 277],
		text: [0.92, 0.012, 277],
		accent: [0.67, 0.17, 277]
	}
};

const none: ThemeColors = { background: null, panel: null, accent: null };

/** The saved colour sets in Settings → Appearance. "Indigo" is the theme itself. */
export const PRESETS: { name: string; colors: ColorSettings }[] = [
	{ name: 'Indigo', colors: { light: none, dark: none } },
	{
		name: 'Hearth',
		colors: {
			light: { background: '#f1e9da', panel: '#fffdf8', accent: '#c75b39' },
			dark: { background: '#1b1917', panel: '#232020', accent: '#e07a52' }
		}
	}
];
export const DEFAULT_HUE = 277;

/** The preset in use, or undefined when a colour was changed by hand. */
export function presetOf(colors: ColorSettings, hue: number): string | undefined {
	const same = (a: ThemeColors, b: ThemeColors) =>
		a.background === b.background && a.panel === b.panel && a.accent === b.accent;
	return PRESETS.find(
		(p) =>
			hue === DEFAULT_HUE && same(colors.light, p.colors.light) && same(colors.dark, p.colors.dark)
	)?.name;
}

/** `#1B1917`, `1b1917` or `#abc` as `#rrggbb`; null when it is not a hex colour. */
export function parseHex(text: string): string | null {
	const digits = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim())?.[1].toLowerCase();
	if (!digits) return null;
	return '#' + (digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits);
}

/** Björn Ottosson's OKLab matrices; colours outside sRGB are clipped. */
export function oklchToHex([l, c, h]: [number, number, number]): string {
	const a = c * Math.cos((h * Math.PI) / 180);
	const b = c * Math.sin((h * Math.PI) / 180);
	const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const linear = [
		4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
		-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
		-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S
	];
	const channel = (x: number) => {
		const v = Math.min(1, Math.max(0, x));
		const s = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
		return Math.round(s * 255)
			.toString(16)
			.padStart(2, '0');
	};
	return '#' + linear.map(channel).join('');
}

/** WCAG contrast ratio of two `#rrggbb` colours, 1 to 21. */
export function contrast(a: string, b: string): number {
	const luminance = (hex: string) => {
		const [r, g, bl] = [1, 3, 5].map((i) => {
			const v = parseInt(hex.slice(i, i + 2), 16) / 255;
			return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
	};
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

/** What is on screen: the user's colour, else the theme's. */
export function shown(colors: ThemeColors, mode: Mode, part: Part, hue: number): string {
	const [l, c, h] = THEME[mode][part];
	return parseHex(colors[part] ?? '') ?? oklchToHex([l, c, part === 'accent' ? hue : h]);
}

/** Why these colours can't be used together, or null when everything stays readable.
    7:1 for text, because small text is drawn at 65% strength; 3:1 for the accent. */
export function problem(colors: ThemeColors, mode: Mode, hue: number): string | null {
	const text = oklchToHex(THEME[mode].text);
	const surfaces = (['background', 'panel'] as const).map((p) => shown(colors, mode, p, hue));
	if (surfaces.some((s) => contrast(s, text) < 7))
		return `Too ${mode === 'dark' ? 'light' : 'dark'} for the ${mode} theme: text would be hard to read.`;
	const accent = shown(colors, mode, 'accent', hue);
	if (surfaces.some((s) => contrast(s, accent) < 3))
		return 'The accent and the colour behind it are too close to tell apart.';
	return null;
}

/** CSS variables to set over the theme. Borders and wells mix from these in layout.css. */
export function colorVars(colors: ThemeColors | undefined, mode: Mode): Record<string, string> {
	const background = parseHex(colors?.background ?? '');
	const panel = parseHex(colors?.panel ?? '');
	const accent = parseHex(colors?.accent ?? '');
	const vars: Record<string, string> = {};
	if (background) vars['--color-base-200'] = background;
	if (panel) vars['--color-base-100'] = panel;
	if (background || panel)
		vars['--color-base-300'] =
			'color-mix(in oklab, var(--color-base-content) 10%, var(--color-base-200))';
	if (accent) {
		const on = contrast(accent, '#ffffff') >= 4 ? '#ffffff' : '#1e120c';
		vars['--color-primary'] = vars['--color-secondary'] = accent;
		vars['--color-primary-content'] = vars['--color-secondary-content'] = on;
		// "Good" is normally the accent; a red or orange one would pass for Again or Hard.
		vars['--grade-good'] = mode === 'dark' ? 'oklch(77% 0.11 135)' : 'oklch(50% 0.09 135)';
	}
	return vars;
}
