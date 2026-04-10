import type {
  PortableTextBlock,
  PortableTextMarkDef,
  PortableTextSpan,
  PortableTextTextBlock,
} from '../../types/portable-text'
import type { TiptapBlockNode, TiptapDoc, TiptapMark, TiptapNode } from './types'

const HEADING_PATTERN = /^h([1-6])$/

const isTextBlock = (block: PortableTextBlock): block is PortableTextTextBlock => block._type === 'block'

/**
 * mapping van Portable Text-decorators naar TipTap mark types.
 */
const DECORATOR_MAP: Record<string, string> = {
  strong: 'bold',
  em: 'italic',
  underline: 'underline',
}

const spansToInline = (
  spans: PortableTextSpan[] | undefined,
  markDefs: PortableTextMarkDef[] | undefined,
): TiptapNode[] => {
  if (!spans?.length) return []

  const result: TiptapNode[] = []
  for (const span of spans) {
    if (!span.text) continue

    const marks: TiptapMark[] = []
    for (const mark of span.marks ?? []) {
      const decorator = DECORATOR_MAP[mark]
      if (decorator) {
        marks.push({ type: decorator })
        continue
      }

      // moet een markDef referentie zijn (bv. een link).
      const def = markDefs?.find(d => d._key === mark)
      if (def?._type === 'link') {
        marks.push({ type: 'link', attrs: { href: (def.href as string | undefined) ?? '' } })
      }
    }

    result.push({
      type: 'text',
      text: span.text,
      ...(marks.length ? { marks } : {}),
    })
  }
  return result
}

const blockToParagraph = (block: PortableTextTextBlock): TiptapBlockNode => ({
  type: 'paragraph',
  content: spansToInline(block.children, block.markDefs),
})

const blockToHeading = (block: PortableTextTextBlock, level: number): TiptapBlockNode => ({
  type: 'heading',
  attrs: { level },
  content: spansToInline(block.children, block.markDefs),
})

const blockToBlockquote = (block: PortableTextTextBlock): TiptapBlockNode => ({
  type: 'blockquote',
  content: [blockToParagraph(block)],
})

/**
 * Stelt een aaneengesloten reeks list-blocks van hetzelfde type (bullet of number) samen in een geneste TipTap lijst.
 *
 * In portable text kun je in 1 lijst, items met verschillend type hebben (bv. een nummer-item op level 2 onder een bullet op level 1). In TipTap moet je voor alles een nieuwe lijst-node openen.
 */
const buildList = (
  items: PortableTextTextBlock[],
  listType: 'bullet' | 'number',
): TiptapBlockNode => {
  const tipType = listType === 'bullet' ? 'bulletList' : 'orderedList'

  const root: TiptapBlockNode = { type: tipType, content: [] }
  // stack van openstaande lijst-nodes per niveau (1-indexed)
  const stack: TiptapBlockNode[] = [root]

  for (const item of items) {
    const level = item.level ?? 1

    // sluit lijsten af tot we weer op het juiste niveau zitten
    while (stack.length > level) stack.pop()

    // open nieuwe geneste lijsten als 't dieper moet
    while (stack.length < level) {
      const parentList = stack[stack.length - 1]!
      const parentItems = parentList.content ?? []
      const lastItem = parentItems[parentItems.length - 1] as TiptapBlockNode | undefined

      const nestedList: TiptapBlockNode = { type: tipType, content: [] }
      if (lastItem) {
        lastItem.content = [...(lastItem.content ?? []), nestedList]
      }
      else {
        // geen voorgaand item om in te nesten; forceer een leeg item zodat
        // de structuur hetzelfde blijft.
        const placeholder: TiptapBlockNode = {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [] }, nestedList],
        }
        parentList.content = [...parentItems, placeholder]
      }
      stack.push(nestedList)
    }

    const currentList = stack[stack.length - 1]!
    currentList.content = [
      ...(currentList.content ?? []),
      {
        type: 'listItem',
        content: [blockToParagraph(item)],
      },
    ]
  }

  return root
}

/**
 * vertaalt een Portable Text-array naar een TipTap-doc. 
*/ 
export const portableTextToTiptap = (blocks: PortableTextBlock[]): TiptapDoc => {
  const content: TiptapNode[] = []
  let i = 0

  while (i < blocks.length) {
    const block = blocks[i]!

    // custom block objects -> bijbehorende TipTap node.
    if (!isTextBlock(block)) {
      switch (block._type) {
        case 'image': {
          content.push({
            type: 'image',
            attrs: {
              src: (block.src as string | undefined) ?? '',
              alt: (block.alt as string | undefined) ?? '',
            },
          })
          break
        }
        case 'videoEmbed': {
          content.push({
            type: 'videoEmbed',
            attrs: { url: (block.url as string | undefined) ?? '' },
          })
          break
        }
        case 'embed': {
          content.push({
            type: 'embed',
            attrs: {
              url: (block.url as string | undefined) ?? '',
              html: (block.html as string | undefined) ?? '',
            },
          })
          break
        }
        case 'file': {
          content.push({
            type: 'file',
            attrs: {
              filename: (block.filename as string | undefined) ?? '',
              filetype: (block.filetype as string | undefined) ?? '',
              size: Number(block.size ?? 0),
            },
          })
          break
        }
        // onbekende object types: negeren
      }
      i++
      continue
    }

    // aaneengesloten lijst-items met hetzelfde listType samenvoegen.
    if (block.listItem === 'bullet' || block.listItem === 'number') {
      const listType = block.listItem
      const start = i
      while (i < blocks.length) {
        const next = blocks[i]
        if (!next || !isTextBlock(next) || next.listItem !== listType) break
        i++
      }
      const items = blocks.slice(start, i) as PortableTextTextBlock[]
      content.push(buildList(items, listType))
      continue
    }

    const style = block.style ?? 'normal'
    const headingMatch = HEADING_PATTERN.exec(style)
    if (headingMatch) {
      content.push(blockToHeading(block, Number(headingMatch[1])))
    }
    else if (style === 'blockquote') {
      content.push(blockToBlockquote(block))
    }
    else {
      content.push(blockToParagraph(block))
    }
    i++
  }

  return { type: 'doc', content }
}
