// Formatting helpers (dates in the project's time zone, compact numbers, Markdown → plain text).

import type { Day, Time } from '@shared/model';

export const PROJECT_TZ = 'America/Los_Angeles';

const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: PROJECT_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const timeFmt = new Intl.DateTimeFormat('zh-CN', {
  timeZone: PROJECT_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
});

/** Calendar day of a timestamp in America/Los_Angeles ("YYYY-MM-DD"). */
export function dayOf(t: Time | Date): Day {
  return dayFmt.format(typeof t === 'string' ? new Date(t) : t);
}

/** "2026-11-11 20:07" in the project time zone. */
export function formatTime(t?: Time): string {
  if (!t) return '—';
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return t;
  return timeFmt.format(d).replace(/\//g, '-');
}

/** Relative day phrase in Chinese ("今天", "3 天前"), falling back to the date. */
export function relativeDay(day: Day, today: Day = dayOf(new Date())): string {
  const ms = Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`);
  const n = Math.round(ms / 86400000);
  if (Number.isNaN(n)) return day;
  if (n === 0) return '今天';
  if (n === 1) return '昨天';
  if (n > 1 && n < 14) return `${n} 天前`;
  return day;
}

/** Relative phrase of a timestamp measured from `now` ("刚刚", "3 小时前", "昨天", else the date). */
export function relativeTimeFrom(t: Time | undefined, now: number = Date.now()): string {
  if (!t) return '—';
  const ms = now - Date.parse(t);
  if (Number.isNaN(ms)) return t;
  const min = Math.round(ms / 60000);
  if (min < 1) return '刚刚';
  if (min < 60) return `${min} 分钟前`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} 小时前`;
  const d = Math.round(h / 24);
  if (d === 1) return '昨天';
  if (d < 14) return `${d} 天前`;
  return dayOf(t);
}

/**
 * Relative phrase of a timestamp as seen from the reading point: with an as-of day selected, by
 * calendar days from that day ("今天" for an event of that day, "3 天前"), as the task pages
 * measure; without one, from now. So one event reads the same on every page of a past day.
 */
export function relativeAt(t: Time | undefined, asOf?: Day, now: number = Date.now()): string {
  if (!t) return '—';
  if (!asOf) return relativeTimeFrom(t, now);
  if (Number.isNaN(Date.parse(t))) return t;
  const day = dayOf(t);
  return day > asOf ? day : relativeDay(day, asOf);
}

/**
 * The rest of an owner-decision question after its title (the title is shown as the heading): a
 * parenthetical right after the title and the separating punctuation are dropped, so the body
 * never starts with "；" or "。" ("…固定方式；最迟在…" → "最迟在…").
 */
export function questionTail(rest: string): string {
  return rest
    .replace(/^\s*[（(][^）)]*[）)]/, '')
    .replace(/^[\s：:，,；;。.、!！?？—–-]+/, '')
    .trim();
}

export function shortSha(sha?: string): string {
  return sha ? sha.slice(0, 7) : '';
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Markdown source → short plain text for previews (hover cards, titles). Not a renderer: drops
 * emphasis, link targets, code ticks and `<br>`; keeps the words. Inline math becomes readable text
 * (texToPlain: `$\mathbb{Q}[x]$` → "ℚ[x]"), also when the text was cut inside a formula.
 */
export function mdToPlain(md: string | undefined, max = 0): string {
  if (!md) return '';
  // Code spans and math are set aside first so emphasis and link rules do not touch them.
  const held: string[] = [];
  const hold = (t: string) => `\u0000${held.push(t) - 1}\u0000`;
  let s = md
    .replace(/(`+)(.+?)\1/g, (_, _ticks: string, c: string) => hold(c.trim()))
    .replace(/(?<!\\)\$\$([\s\S]+?)(?<!\\)\$\$/g, (_, m: string) => hold(texToPlain(m)))
    .replace(/(?<!\\)\$((?:\\[\s\S]|[^\\$])+)\$/g, (_, m: string) => hold(texToPlain(m)))
    // A lone "$" left over: the text was cut in the middle of a formula.
    .replace(/(?<!\\)\$((?:\\[\s\S]|[^\\$])*)$/, (_, m: string) => hold(texToPlain(m)))
    .replace(/\\\$/g, '$')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1$2')
    .replace(/^#+\s+/gm, '')
    .replace(/\u0000(\d+)\u0000/g, (_, i: string) => held[Number(i)] ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (max > 0 && s.length > max) s = `${s.slice(0, max - 1).trimEnd()}…`;
  return s;
}

/**
 * A title as plain text (chips, tooltips, `title` attributes): Markdown and inline math flattened
 * by mdToPlain. Titles without markup come back unchanged.
 */
export function plainTitle(title: string): string {
  return /[$`*[<\\]/.test(title) ? mdToPlain(title) : title;
}

// ------------------------------------------------------------------------------------------------
// TeX → plain text

const BLACKBOARD: Record<string, string> = {
  A: '𝔸', B: '𝔹', C: 'ℂ', D: '𝔻', E: '𝔼', F: '𝔽', G: '𝔾', H: 'ℍ', I: '𝕀', J: '𝕁', K: '𝕂', L: '𝕃', M: '𝕄',
  N: 'ℕ', O: '𝕆', P: 'ℙ', Q: 'ℚ', R: 'ℝ', S: '𝕊', T: '𝕋', U: '𝕌', V: '𝕍', W: '𝕎', X: '𝕏', Y: '𝕐', Z: 'ℤ',
  1: '𝟙',
};

const TEX_SYMBOL: Record<string, string> = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ϵ', varepsilon: 'ε', zeta: 'ζ', eta: 'η',
  theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π',
  rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'ϕ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ',
  Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  cdot: '·', times: '×', div: '÷', pm: '±', mp: '∓', circ: '∘', ast: '∗', star: '⋆', bullet: '•',
  le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', equiv: '≡', sim: '∼',
  simeq: '≃', cong: '≅', propto: '∝', ll: '≪', gg: '≫', mid: '|', nmid: '∤', divides: '|',
  to: '→', rightarrow: '→', leftarrow: '←', gets: '←', leftrightarrow: '↔', Rightarrow: '⇒',
  Leftarrow: '⇐', Leftrightarrow: '⇔', implies: '⟹', iff: '⟺', mapsto: '↦', longrightarrow: '⟶',
  longmapsto: '⟼', hookrightarrow: '↪', twoheadrightarrow: '↠', uparrow: '↑', downarrow: '↓',
  in: '∈', notin: '∉', ni: '∋', subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇', cup: '∪',
  cap: '∩', setminus: '∖', emptyset: '∅', varnothing: '∅', forall: '∀', exists: '∃', neg: '¬',
  lnot: '¬', land: '∧', wedge: '∧', lor: '∨', vee: '∨', oplus: '⊕', otimes: '⊗', perp: '⊥',
  infty: '∞', partial: '∂', nabla: '∇', sum: '∑', prod: '∏', int: '∫', ell: 'ℓ', hbar: 'ℏ',
  prime: '′', ldots: '…', dots: '…', cdots: '⋯', vdots: '⋮',
  lvert: '|', rvert: '|', vert: '|', lVert: '‖', rVert: '‖', Vert: '‖', langle: '⟨', rangle: '⟩',
  lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', lbrace: '{', rbrace: '}', backslash: '\\',
  quad: ' ', qquad: ' ', bmod: 'mod',
  // Sizing and style switches: no text of their own.
  left: '', right: '', big: '', Big: '', bigg: '', Bigg: '', bigl: '', bigr: '', Bigl: '', Bigr: '',
  displaystyle: '', textstyle: '', scriptstyle: '', limits: '', nolimits: '',
  // Left over only when a group is cut or malformed (the forms with braces are read first).
  frac: '', dfrac: '', tfrac: '', sqrt: '√', mathbb: '', mathrm: '', mathit: '', mathbf: '', mathsf: '',
  mathtt: '', mathcal: '', mathscr: '', mathfrak: '', boldsymbol: '', bm: '', operatorname: '', text: '',
  textrm: '', textit: '', textbf: '', texttt: '', textsf: '', mbox: '', hbox: '',
};

const SUP: Record<string, string> = {
  0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻',
  '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ', k: 'ᵏ', m: 'ᵐ', j: 'ʲ', x: 'ˣ', y: 'ʸ',
  t: 'ᵗ', '′': '′', '*': '*',
};
const SUB: Record<string, string> = {
  0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋',
  '−': '₋', '=': '₌', '(': '₍', ')': '₎', a: 'ₐ', e: 'ₑ', o: 'ₒ', x: 'ₓ', h: 'ₕ', k: 'ₖ', l: 'ₗ',
  m: 'ₘ', n: 'ₙ', p: 'ₚ', s: 'ₛ', t: 'ₜ', i: 'ᵢ', j: 'ⱼ', r: 'ᵣ', u: 'ᵤ', v: 'ᵥ',
};

/** "(a+b)" for compound parts of a fraction or root, "a" for a single symbol. */
const group = (t: string) => {
  const s = t.trim();
  return [...s].length > 1 && /[^\p{L}\p{N}]/u.test(s) ? `(${s})` : s;
};

/** x^{-1} → x⁻¹, a_{ij} → aᵢⱼ; scripts without a Unicode form keep the caret / underscore. */
function script(marker: '^' | '_', body: string): string {
  const map = marker === '^' ? SUP : SUB;
  const chars = [...body.replace(/\s+/g, '')];
  if (chars.length > 0 && chars.every(c => map[c] !== undefined)) return chars.map(c => map[c]).join('');
  return `${marker}${group(body)}`;
}

/**
 * Inline TeX → readable plain text for places that cannot render math (chips, tooltips, search
 * snippets): \mathbb{Q} → ℚ, Greek letters and common operators → Unicode, \frac{a}{b} → a/b,
 * simple sub/superscripts → Unicode scripts. Unknown commands lose their backslash.
 */
export function texToPlain(tex: string): string {
  // Escaped braces and underscores are literal; set them aside before grouping braces are dropped
  // and scripts are read. A TeX line break is a space.
  let s = tex
    .replace(/\\\\/g, ' ')
    .replace(/\\\{/g, '\u0001')
    .replace(/\\\}/g, '\u0002')
    .replace(/\\_/g, '\u0003');
  for (let i = 0; i < 4 && /\\[a-zA-Z]+\s*\{/.test(s); i++) {
    s = s
      .replace(/\\mathbb\s*\{\s*([A-Za-z1])\s*\}/g, (_, c: string) => BLACKBOARD[c] ?? c)
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, a: string, b: string) => `${group(a)}/${group(b)}`)
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, (_, a: string) => `√${group(a)}`)
      .replace(
        /\\(?:math(?:rm|it|bf|sf|tt|cal|scr|frak)|boldsymbol|bm|operatorname\*?|text(?:rm|it|bf|tt|sf)?|mbox|hbox)\s*\{([^{}]*)\}/g,
        '$1',
      );
  }
  s = s
    .replace(/\\mathbb\s*\{?\s*([A-Za-z1])\}?/g, (_, c: string) => BLACKBOARD[c] ?? c)
    .replace(/\\(?:math(?:rm|it|bf|sf|tt|cal|scr|frak)|boldsymbol|bm)\s+([A-Za-z])/g, '$1')
    .replace(/\\not\s*\\in(?![a-zA-Z])/g, '∉')
    .replace(/\\not\s*=/g, '≠')
    .replace(/\\([a-zA-Z]+)/g, (_, name: string) => TEX_SYMBOL[name] ?? name)
    .replace(/\\[,;:> ]/g, ' ')
    .replace(/\\!/g, '')
    .replace(/\\\|/g, '‖')
    .replace(/\\([%$&#])/g, '$1')
    .replace(/([\^_])\s*\{([^{}]*)\}/g, (_, m: '^' | '_', b: string) => script(m, b))
    .replace(/([\^_])\s*([^\s{}\\])/g, (_, m: '^' | '_', b: string) => script(m, b))
    .replace(/[{}]/g, '')
    .replace(/[~&]/g, ' ')
    .replace(/\u0001/g, '{')
    .replace(/\u0002/g, '}')
    .replace(/\u0003/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}
