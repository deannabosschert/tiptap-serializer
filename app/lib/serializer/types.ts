/**
 * Minimaal getypeerde TipTap / ProseMirror JSON shape.
 *
 * TipTap geeft via `editor.getJSON()` en accepteert via `setContent(json)`
 * een ProseMirror document. We typen alleen wat we nodig hebben voor de
 * serialisatie naar Portable Text.
 */

export interface TiptapMark {
  type: string
  attrs?: Record<string, unknown>
}

export interface TiptapTextNode {
  type: 'text'
  text: string
  marks?: TiptapMark[]
}

export interface TiptapBlockNode {
  type: string
  attrs?: Record<string, unknown>
  content?: TiptapNode[]
  marks?: TiptapMark[]
}

export type TiptapNode = TiptapTextNode | TiptapBlockNode

export interface TiptapDoc {
  type: 'doc'
  content?: TiptapNode[]
}
