/* ---------- typing into a text box types ----------
   The game listens for letters everywhere (H gets you out of the truck, F the flashlight...). When you're typing in a text box
   (the scene editor, the title cards, anything), none of that runs: the key goes to the box only. A box that wants Enter or Esc
   for itself hangs a _keyHook on the element. This file is first in the build, so it hears every key before anything else. */
for (const type of ['keydown', 'keypress']) addEventListener(type, e => { const t = e.target; if (!t || !t.tagName) return;
  const typing = t.tagName === 'TEXTAREA' || t.isContentEditable || (t.tagName === 'INPUT' && /^(text|search|number|email|url|password|)$/i.test(t.type || ''));
  if (!typing) return; if (type === 'keydown' && t._keyHook) t._keyHook(e); e.stopImmediatePropagation(); }, true);
