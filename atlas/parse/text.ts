// Plain text of mdast nodes, as the parse layer gives it (headings, table cells, link text).
// Plain module: it runs in the browser as well as in Node, and holds no parser.

import type { Heading, Nodes } from 'mdast';

const BR = /^<br\s*\/?>$/i;

/**
 * Plain text of an mdast node: text and code values, link text, image alt, `$…$` math kept with
 * its delimiters, `<br>` and hard breaks as newlines, other HTML dropped; block children joined
 * by newlines.
 */
export function plainOf(node: Nodes): string {
  switch (node.type) {
    case 'text':
    case 'inlineCode':
    case 'code':
    case 'math':
      return node.value;
    case 'inlineMath':
      return `$${node.value}$`;
    case 'html':
      return BR.test(node.value.trim()) ? '\n' : '';
    case 'break':
      return '\n';
    case 'image':
      return node.alt ?? '';
    case 'imageReference':
      return node.alt ?? '';
    case 'footnoteReference':
    case 'definition':
    case 'thematicBreak':
      return '';
    case 'root':
    case 'blockquote':
    case 'list':
    case 'listItem':
    case 'table':
    case 'tableRow':
    case 'footnoteDefinition':
      return (node.children as Nodes[]).map(plainOf).filter(s => s !== '').join('\n');
    default:
      return 'children' in node ? (node.children as Nodes[]).map(plainOf).join('') : '';
  }
}

/** The text a heading's anchor is made from (what GitHub renders): its children's plain text, trimmed. */
export function headingText(node: Heading): string {
  return node.children.map(c => plainOf(c as Nodes)).join('').trim();
}
