// CodeMirror leaves Tab to focus navigation. With Vim on, Tab in insert mode indents at the
// cursor by the tab-width setting (spaces, so typed answers match space-indented references);
// in normal mode it still moves focus, which is the way out of the editor by keyboard.
import { indentUnit } from '@codemirror/language';
import { keymap } from '@codemirror/view';
import { getCM } from '@replit/codemirror-vim';

export const vimTab = keymap.of([
	{
		key: 'Tab',
		run: (view) => {
			if (!getCM(view)?.state.vim?.insertMode) return false;
			view.dispatch(view.state.replaceSelection(view.state.facet(indentUnit)), {
				scrollIntoView: true,
				userEvent: 'input'
			});
			return true;
		}
	}
]);
