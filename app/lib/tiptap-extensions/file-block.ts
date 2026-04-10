import { Node, mergeAttributes } from '@tiptap/core'
import { formatBytes } from '../format-bytes'

/**
 * custom TipTap node voor het Portable Text `file` block-object.
 *
 * Geen inline content/editable children
 * Portable text-velden mappen naar node attributes zodat ze accessed kunnen worden via `node.attrs`.
 */
export const FileBlock = Node.create({
  name: 'file',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      filename: { default: '' },
      filetype: { default: '' },
      size: { default: 0 },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-file-block]' }]
  },

  renderHTML({ HTMLAttributes, node }) {
    const sizeLabel = node.attrs.size ? ` • ${formatBytes(Number(node.attrs.size))}` : ''
    const typeLabel = node.attrs.filetype ? String(node.attrs.filetype).toUpperCase() : 'BESTAND'
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-file-block': '',
        'class': 'tt-file-block',
      }),
      ['span', { class: 'tt-file-icon' }, '📎'],
      ['div', { class: 'tt-file-meta' },
        ['div', { class: 'tt-file-name' }, node.attrs.filename || 'Bestand'],
        ['div', { class: 'tt-file-info' }, `${typeLabel}${sizeLabel}`],
      ],
    ]
  },
})
