import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	colorVars,
	contrast,
	oklchToHex,
	parseHex,
	PRESETS,
	presetOf,
	problem,
	THEME
} from './colors';

const none = { background: null, panel: null, accent: null };
const hearth = PRESETS.find((p) => p.name === 'Hearth')!.colors;

describe('colours', () => {
	it('reads hex colours and refuses anything else', () => {
		expect(parseHex(' 1B1917 ')).toBe('#1b1917');
		expect(parseHex('#abc')).toBe('#aabbcc');
		for (const bad of ['', '#12', '#12345g', 'red', 'url(x)']) expect(parseHex(bad)).toBeNull();
	});

	it('converts OKLCH and measures contrast', () => {
		expect(oklchToHex([1, 0, 0])).toBe('#ffffff');
		expect(oklchToHex([0.628, 0.2577, 29.23])).toBe('#ff0000');
		expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
	});

	it('has the same theme colours as layout.css', () => {
		const css = readFileSync('src/routes/layout.css', 'utf8');
		const [, light, dark] = css.split("@plugin 'daisyui/theme'");
		const names = {
			background: 'base-200',
			panel: 'base-100',
			text: 'base-content',
			accent: 'primary'
		};
		for (const [mode, block] of [
			['light', light],
			['dark', dark]
		] as const)
			for (const [part, name] of Object.entries(names)) {
				const m = new RegExp(
					`--color-${name}: oklch\\(([\\d.]+)% ([\\d.]+) (?:var\\(--accent-hue, )?(\\d+)`
				);
				const [l, c, h] = m.exec(block)!.slice(1).map(Number);
				const want = THEME[mode][part as keyof typeof names];
				expect(
					[l / 100, c, h].map((n) => +n.toFixed(4)),
					`${mode} ${part}`
				).toEqual(want);
			}
	});

	it('takes the built-in and the Hearth colours, and refuses unreadable ones', () => {
		for (const mode of ['light', 'dark'] as const) {
			expect(problem(none, mode, 277)).toBeNull();
			expect(problem(hearth[mode], mode, 277)).toBeNull();
		}
		expect(problem({ ...none, panel: '#ffffff' }, 'dark', 277)).toMatch(/Too light/);
		expect(problem({ ...none, background: '#333333' }, 'light', 277)).toMatch(/Too dark/);
		expect(problem({ ...none, accent: '#232020' }, 'dark', 277)).toMatch(/accent/);
	});

	it('sets nothing by default and ignores values that are not hex', () => {
		expect(colorVars(none, 'dark')).toEqual({});
		expect(colorVars(undefined, 'dark')).toEqual({});
		expect(colorVars({ ...none, background: 'url(//x)' }, 'dark')).toEqual({});
		const vars = colorVars(hearth.dark, 'dark');
		expect(vars['--color-base-200']).toBe('#1b1917');
		expect(vars['--color-primary-content']).toBe('#1e120c');
	});

	it('knows which preset is in use', () => {
		expect(presetOf({ light: none, dark: none }, 277)).toBe('Indigo');
		expect(presetOf(structuredClone(hearth), 277)).toBe('Hearth');
		expect(presetOf({ light: none, dark: none }, 100)).toBeUndefined();
		expect(
			presetOf({ ...hearth, dark: { ...hearth.dark, accent: '#ffffff' } }, 277)
		).toBeUndefined();
	});
});
