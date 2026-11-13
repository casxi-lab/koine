// Typeahead for the command palette. The palette mounts a moment after ⌘K, "/" or a click on a
// search button (its module loads lazily, and the dialog renders on a later pass), and what is typed
// in between must be kept, in order. Opening the palette therefore focuses a hidden input at once,
// in the same event: every kind of input lands there natively (keys, Backspace, IME composition,
// paste, inserted text). When the palette's own input takes focus, it takes the text over and puts
// the caret at the end, so the next key appends (nothing is selected). Enter typed meanwhile opens
// the top hit once it is known; Escape closes the palette.
//
// The hidden input lives outside React (one element on <body>), so it exists before the palette's
// chunk has loaded and survives route changes.

import { useUi } from '@/data';

let field: HTMLInputElement | undefined;
/** Focus to give back when the palette closes (what had focus before the typeahead took it). */
let returnTo: HTMLElement | null = null;
/** A typeahead is running: started, not yet taken by the palette or cancelled. */
let running = false;
/** The palette took the text over; its close gives focus back to `returnTo`. */
let handedOver = false;
/** Enter was the last key typed into the typeahead. */
let enter = false;

function input(): HTMLInputElement {
  if (field?.isConnected) return field;
  const el = document.createElement('input');
  el.type = 'text';
  el.tabIndex = -1;
  el.autocomplete = 'off';
  el.spellcheck = false;
  el.setAttribute('autocapitalize', 'off');
  el.setAttribute('autocorrect', 'off');
  el.setAttribute('aria-label', '搜索');
  el.setAttribute('data-testid', 'palette-typeahead');
  // Rendered (so it can take focus) but invisible; 16 px keeps iOS from zooming when it is focused.
  Object.assign(el.style, {
    position: 'fixed', top: '0', left: '0', width: '1px', height: '1px', margin: '0', padding: '0', border: '0',
    opacity: '0', pointerEvents: 'none', fontSize: '16px', caretColor: 'transparent',
  } satisfies Partial<CSSStyleDeclaration>);
  el.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      enter = el.value.trim() !== '';
    } else if (e.key === 'Escape') {
      e.preventDefault();
      useUi.getState().setPaletteOpen(false);
    }
  });
  el.addEventListener('input', () => {
    enter = false;
  });
  document.body.appendChild(el);
  field = el;
  return el;
}

/** Start catching typed text for the palette that is about to open (call in the opening event). */
export function startTypeahead() {
  const el = input();
  if (running && document.activeElement === el) return;
  const prev = document.activeElement;
  returnTo = prev instanceof HTMLElement && prev !== document.body && prev !== el ? prev : null;
  el.value = '';
  enter = false;
  running = true;
  handedOver = false;
  el.focus({ preventScroll: true });
}

/** Text typed so far, without taking it (the palette's first render). */
export function peekTypeahead(): string | undefined {
  return running ? field?.value : undefined;
}

/**
 * Take the typed text over (the palette's input takes focus right after, in the same task). Returns
 * undefined when no typeahead is running (the palette was opened another way, or reopened).
 */
export function takeTypeahead(): { text: string; enter: boolean } | undefined {
  if (!running || !field) return undefined;
  const out = { text: field.value, enter };
  field.value = '';
  enter = false;
  running = false;
  handedOver = true;
  return out;
}

/** The palette closed before taking the text over: drop it and give focus back. */
export function cancelTypeahead() {
  if (!running || !field) return;
  running = false;
  enter = false;
  field.value = '';
  if (document.activeElement === field) {
    if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    else field.blur();
  }
  returnTo = null;
}

/**
 * When the palette that took the text over closes: the element to give focus back to (null for
 * none). Undefined when the palette did not take a typeahead over (its dialog restores focus itself).
 */
export function releaseTypeahead(): HTMLElement | null | undefined {
  if (!handedOver) return undefined;
  handedOver = false;
  const back = returnTo;
  returnTo = null;
  return back?.isConnected ? back : null;
}

/** Open the palette, catching what is typed until it can take focus. */
export function openPalette() {
  if (useUi.getState().paletteOpen) return;
  startTypeahead();
  useUi.getState().setPaletteOpen(true);
}
