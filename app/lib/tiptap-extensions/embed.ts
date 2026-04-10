import { Node, mergeAttributes } from '@tiptap/core'

/**
 * custom TipTap node voor het Portable Text `embed` block-object.
 * Bewaart een URL en (optioneel) een HTML-snippet zoals in Portable text staat
 * In de editor zelf tonen we alleen een placeholder though
 */
export const Embed = Node.create({
  name: 'embed',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      url: { default: '' },
      html: { default: '' },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-embed]' }]
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-embed': '',
        'class': 'tt-embed-block',
      }),
      ['div', { class: 'tt-embed-label' }, '🔗 Embed'],
      ['div', { class: 'tt-embed-url' }, String(node.attrs.url ?? '') || '(geen URL)'],
    ]
  },
})
