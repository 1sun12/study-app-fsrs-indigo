// @vitest-environment jsdom
import { indentUnit } from '@codemirror/language';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { vim } from '@replit/codemirror-vim';
import { expect, it } from 'vitest';
import { vimTab } from './vimTab';

/** Sends a keydown the way the browser would; true when the editor took it. */
function press(view: EditorView, key: string) {
	const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
	view.contentDOM.dispatchEvent(e);
	return e.defaultPrevented;
}

it('Tab indents in Vim insert mode and leaves the editor from normal mode', () => {
	const view = new EditorView({
		parent: document.body,
		state: EditorState.create({ doc: 'x', extensions: [vim(), vimTab, indentUnit.of('  ')] })
	});
	expect(press(view, 'Tab')).toBe(false);
	expect(view.state.doc.toString()).toBe('x');
	press(view, 'i');
	expect(press(view, 'Tab')).toBe(true);
	expect(view.state.doc.toString()).toBe('  x');
	view.destroy();
});
