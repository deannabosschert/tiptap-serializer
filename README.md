# Portable Text-editor (TipTap + custom serializer)

Proof-of-concept: een rich text editor in een **Nuxt 4 / Vue 3** app, gebouwd op
[**TipTap**](https://tiptap.dev/).

De editor leeft op TipTap's JSON format, ProseMirror is de editor-engine waar TipTap bovenop gebouwd is. Voor
opslag en uitwisseling met de rest van de stack willen we echter
**Portable Text** als bronformaat houden (zoals Sanity dat ook doet), vandaar dat we een **custom serializer** hebben die in
beide richtingen tussen TipTap JSON en Portable Text JSON vertaalt.

## Setup

```bash
yarn install
yarn dev
```

Open `/editor` (de root redirect daarheen).

## Projectstructuur

| Pad | Rol |
|---|---|
| [app/components/TiptapEditor.client.vue](app/components/TiptapEditor.client.vue) | Vue 3 editor-component op basis van `@tiptap/vue-3` |
| [app/lib/serializer/tiptap-to-portable-text.ts](app/lib/serializer/tiptap-to-portable-text.ts) | Serializer **TipTap JSON -> Portable Text**. |
| [app/lib/serializer/portable-text-to-tiptap.ts](app/lib/serializer/portable-text-to-tiptap.ts) | Deserializer **Portable Text -> TipTap JSON**. |
| [app/lib/serializer/types.ts](app/lib/serializer/types.ts) | Types |
| [app/lib/serializer/key.ts](app/lib/serializer/key.ts) | `_key` generator voor PT blocks/spans. |
| [app/lib/tiptap-extensions/](app/lib/tiptap-extensions/) | Custom TipTap nodes voor `file`, `videoEmbed` en `embed`. |
| [app/lib/video.ts](app/lib/video.ts) | YouTube/Vimeo helpers (provider-detectie, thumbnail). |
| [app/lib/format-bytes.ts](app/lib/format-bytes.ts) | Bytes -> KB/MB helper voor de file-block. |
| [app/types/portable-text.ts](app/types/portable-text.ts) | Types |
| [app/pages/editor.vue](app/pages/editor.vue) | Editorpagina met voorbeelddata en JSON-output. |
| [nuxt.config.ts](nuxt.config.ts) | Config |

## Serializer

### Schema-mapping


| Portable Text | TipTap / ProseMirror |
|---|---|
| `block` met `style: 'normal'` | `paragraph` |
| `block` met `style: 'h1` t/m `h4` | `heading` met `attrs.level` |
| `block` met `style: 'blockquote'` | `blockquote` -> `paragraph` |
| `block` met `listItem: 'bullet'` | `bulletList` -> `listItem` -> `paragraph` |
| `block` met `listItem: 'number'` | `orderedList` -> `listItem` -> `paragraph` |
| `span.marks: ['strong']` | mark `bold` |
| `span.marks: ['em']` | mark `italic` |
| `span.marks: ['underline']` | mark `underline` |
| `markDefs[].link` (referentie via mark _key) | mark `link` met `attrs.href` |
| `image` blockObject | `image` node met `attrs.src` / `attrs.alt` |
| `videoEmbed` blockObject | custom `videoEmbed` node met `attrs.url` |
| `embed` blockObject | custom `embed` node met `attrs.url` / `attrs.html` |
| `file` blockObject | custom `file` node met `attrs.filename` / `filetype` / `size` |

### Block objects

`image` zit kant en klaar in `@tiptap/extension-image`. `videoEmbed`, `embed` en `file` zijn maatwerk: drie atomic block-nodes in [app/lib/tiptap-extensions/](app/lib/tiptap-extensions/) die alleen hun PT-attributen op `node.attrs` opslaan en in de editor een placeholder renderen. De serializer leest die attributen direct terug, dus toevoegen van een nieuw type is een kwestie van: extension toevoegen + één case in elke serializer.
- **TipTap** nest lijsten via daadwerkelijke `bulletList` / `orderedList`
  nodes binnen `listItem`s.
- **Portable Text** houdt het juist plat: elk lijst-item is een gewoon
  block met een `listItem`-type en een `level` (1, 2, 3,etc).

`tiptap-to-portable-text` loopt daarom recursief door geneste lijsten en
slaat ze plat naar opeenvolgende blocks met een oplopend `level`.
`portable-text-to-tiptap` doet het omgekeerde: het groepeert
opeenvolgende lijst-blocks per `listItem`-type en bouwt op basis van het
`level` weer een geneste TipTap lijst op.

### Decorators vs annotaties

Portable Text kent twee soorten marks:

1. **Decorators** (`strong`, `em`, `underline`) ; statische strings, geen
   payload. Worden direct uit een vaste mapping gehaald.
2. **Annotaties** (zoals `link`) ; krijgen een eigen `markDef` met een
   unieke `_key`, die `_key` komt vervolgens als mark in de span te staan.

Bij `tiptap -> portable-text` genereert de serializer voor elke link mark
een nieuwe `markDef` (met `makeKey()`) en zet die `_key` in `span.marks`.
De andere kant op zoekt `portable-text -> tiptap` per niet-decorator mark
de bijbehorende `markDef` op via `_key`-lookup en bouwt daar een TipTap
mark mee.

