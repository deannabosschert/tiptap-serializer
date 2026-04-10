import type {
  PortableTextBlock,
  PortableTextMarkDef,
  PortableTextSpan,
  PortableTextTextBlock,
} from '../../types/portable-text'
import { makeKey } from './key'
import type { TiptapBlockNode, TiptapDoc, TiptapMark, TiptapNode, TiptapTextNode } from './types'

const isText = (node: TiptapNode): node is TiptapTextNode => node.type === 'text'

const HEADING_STYLES = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])

/**
 * mapping van TipTap mark types naar Portable Text decorators.
 * Andere marks (zoals `link`) worden als markDefs behandeld.
 */
const DECORATOR_MAP: Record<string, string> = {
  bold: 'strong',
  italic: 'em',
  underline: 'underline',
}

/**
 * verzamelt decorators + markDefs voor een lijst TipTap marks.
 *
 * decorators zijn statisch (`strong`, `em`, …) en komen direct in het
 * `marks` array van de span.
 * Annotaties (zoals `link`) krijgen een eigen markDef met een unieke `_key`; die `_key` wordt vervolgens als mark in * de span genoteerd.
 */
const collectMarks = (
  marks: TiptapMark[] | undefined,
  markDefs: PortableTextMarkDef[],
): string[] => {
  if (!marks?.length) return []

  const result: string[] = []
  for (const mark of marks) {
    const decorator = DECORATOR_MAP[mark.type]
    if (decorator) {
      result.push(decorator)
      continue
    }

    if (mark.type === 'link') {
      const href = (mark.attrs?.href as string | undefined) ?? ''
      const key = makeKey()
      markDefs.push({ _type: 'link', _key: key, href })
      result.push(key)
    }
  }
  return result
}

const inlineToSpans = (
  inlineNodes: TiptapNode[] | undefined,
  markDefs: PortableTextMarkDef[],
): PortableTextSpan[] => {
  const spans: PortableTextSpan[] = []
  if (!inlineNodes) return spans

  for (const node of inlineNodes) {
    if (!isText(node) || !node.text) continue
    spans.push({
      _type: 'span',
      _key: makeKey(),
      text: node.text,
      marks: collectMarks(node.marks, markDefs),
    })
  }
  return spans
}

interface MakeBlockOptions {
  style: string
  listItem?: 'bullet' | 'number'
  level?: number
}

const makeTextBlock = (
  source: TiptapBlockNode,
  { style, listItem, level }: MakeBlockOptions,
): PortableTextTextBlock => {
  const markDefs: PortableTextMarkDef[] = []
  const children = inlineToSpans(source.content, markDefs)

  // portable text-blocks moeten altijd minstens één (leeg kan ook) span bevatten.
  if (children.length === 0) {
    children.push({ _type: 'span', _key: makeKey(), text: '', marks: [] })
  }

  const block: PortableTextTextBlock = {
    _type: 'block',
    _key: makeKey(),
    style,
    markDefs,
    children,
  }
  if (listItem) {
    block.listItem = listItem
    block.level = level ?? 1
  }
  return block
}

/**
 * loopt recursief door een lijst-node (`bulletList` of `orderedList`) en
 * flattens die naar Portable Text
 */
const flattenListToPortableText = (
  listNode: TiptapBlockNode,
  out: PortableTextBlock[],
  level: number,
): void => {
  const listItem: 'bullet' | 'number' = listNode.type === 'orderedList' ? 'number' : 'bullet'

  for (const item of listNode.content ?? []) {
    if (item.type !== 'listItem' || isText(item)) continue

    for (const child of (item as TiptapBlockNode).content ?? []) {
      if (isText(child)) continue

      if (child.type === 'paragraph') {
        out.push(makeTextBlock(child, { style: 'normal', listItem, level }))
      }
      else if (child.type === 'bulletList' || child.type === 'orderedList') {
        flattenListToPortableText(child, out, level + 1)
      }
    }
  }
}

const convertTopLevelNodesToPortableText = (nodes: TiptapNode[], out: PortableTextBlock[]): void => {
  for (const node of nodes) {
    if (isText(node)) continue

    switch (node.type) {
      case 'paragraph': {
        out.push(makeTextBlock(node, { style: 'normal' }))
        break
      }
      case 'heading': {
        const level = Number(node.attrs?.level ?? 1)
        const style = `h${level}`
        out.push(makeTextBlock(node, { style: HEADING_STYLES.has(style) ? style : 'h1' }))
        break
      }
      case 'blockquote': {
        for (const inner of node.content ?? []) {
          if (!isText(inner) && inner.type === 'paragraph') {
            out.push(makeTextBlock(inner, { style: 'blockquote' }))
          }
        }
        break
      }
      case 'bulletList':
      case 'orderedList': {
        flattenListToPortableText(node, out, 1)
        break
      }
      case 'image': {
        out.push({
          _type: 'image',
          _key: makeKey(),
          src: (node.attrs?.src as string | undefined) ?? '',
          alt: (node.attrs?.alt as string | undefined) ?? '',
        })
        break
      }
      case 'videoEmbed': {
        out.push({
          _type: 'videoEmbed',
          _key: makeKey(),
          url: (node.attrs?.url as string | undefined) ?? '',
        })
        break
      }
      case 'embed': {
        const url = (node.attrs?.url as string | undefined) ?? ''
        const html = (node.attrs?.html as string | undefined) ?? ''
        out.push({
          _type: 'embed',
          _key: makeKey(),
          url,
          ...(html ? { html } : {}),
        })
        break
      }
      case 'file': {
        const filename = (node.attrs?.filename as string | undefined) ?? ''
        const filetype = (node.attrs?.filetype as string | undefined) ?? ''
        const size = Number(node.attrs?.size ?? 0)
        out.push({
          _type: 'file',
          _key: makeKey(),
          filename,
          filetype,
          ...(size > 0 ? { size } : {}),
        })
        break
      }
      case 'horizontalRule': {
        // negeren voor nu
        break
      }
      default: {
        // overig, negeren voor nu
        break
      }
    }
  }
}

/**
 * vertaalt een TipTap-doc naar een Portable Text-array.
 */
export const tiptapToPortableText = (doc: TiptapDoc): PortableTextBlock[] => {
  const blocks: PortableTextBlock[] = []
  convertTopLevelNodesToPortableText(doc.content ?? [], blocks)
  return blocks
}
