import { Node, mergeAttributes } from '@tiptap/core'
import type { DOMOutputSpec } from '@tiptap/pm/model'
import { getProviderLabel, getVideoThumbnail } from '../video'

/**
 * custom TipTap node voor het Portable Text `videoEmbed` block-object.
 * Bewaart de URL; de provider (YouTube/Vimeo) wordt bij het renderen afgeleid voor een previewplaatje en label.
 */
export const VideoEmbed = Node.create({
  name: 'videoEmbed',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      url: { default: '' },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-video-embed]' }]
  },

  renderHTML({ HTMLAttributes, node }) {
    const url = String(node.attrs.url ?? '')
    const provider = getProviderLabel(url)
    const thumb = getVideoThumbnail(url)

    const children: DOMOutputSpec[] = []
    if (thumb) {
      children.push(['img', { src: thumb, alt: '', class: 'tt-video-thumb' }])
    }
    children.push([
      'div',
      { class: 'tt-video-meta' },
      ['div', { class: 'tt-video-provider' }, `▶ ${provider}`],
      ['div', { class: 'tt-video-url' }, url || '(geen URL)'],
    ])

    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-video-embed': '',
        'class': 'tt-video-embed',
      }),
      ...children,
    ] as DOMOutputSpec
  },
})
