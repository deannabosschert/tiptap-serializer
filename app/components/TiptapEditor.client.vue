<script setup lang="ts">
import { Editor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import type { PortableTextBlock } from '../types/portable-text'
import { portableTextToTiptap, tiptapToPortableText } from '../lib/serializer'
import type { TiptapDoc } from '../lib/serializer'
import { Embed, FileBlock, VideoEmbed } from '../lib/tiptap-extensions'

interface Props {
  initialValue?: PortableTextBlock[]
}

const props = withDefaults(defineProps<Props>(), {
  initialValue: () => [],
})

const emit = defineEmits<{
  change: [value: PortableTextBlock[]]
}>()

const editor = ref<Editor | null>(null)
const linkDialogOpen = ref(false)
const linkHref = ref('')
const imageDialogOpen = ref(false)
const imageSrc = ref('')
const imageAlt = ref('')
const videoDialogOpen = ref(false)
const videoUrl = ref('')
const embedDialogOpen = ref(false)
const embedUrl = ref('')
const embedHtml = ref('')
const fileDialogOpen = ref(false)
const fileName = ref('')
const fileType = ref('')
const fileSize = ref(0)

const emitChange = (instance: Editor) => {
  const json = instance.getJSON() as TiptapDoc
  emit('change', tiptapToPortableText(json))
}

onMounted(() => {
  const instance = new Editor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
        strike: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
      }),
      Image.configure({ inline: false }),
      VideoEmbed,
      Embed,
      FileBlock,
    ],
    content: portableTextToTiptap(props.initialValue),
    onUpdate: ({ editor: instance }) => emitChange(instance),
    onCreate: ({ editor: instance }) => emitChange(instance),
  })

  editor.value = instance
})

// sync met wijzigingen aan `initialValue` (bijv. togglen van de voorbeelddata)
watch(
  () => props.initialValue,
  (next) => {
    if (!editor.value) return
    editor.value.commands.setContent(portableTextToTiptap(next), { emitUpdate: false })
    emitChange(editor.value)
  },
)

onBeforeUnmount(() => {
  editor.value?.destroy()
  editor.value = null
})

const isActive = (name: string, attrs?: Record<string, unknown>): boolean => {
  return editor.value?.isActive(name, attrs) ?? false
}

const toggleHeading = (level: 1 | 2 | 3 | 4) => {
  editor.value?.chain().focus().toggleHeading({ level }).run()
}
const toggleBold = () => editor.value?.chain().focus().toggleBold().run()
const toggleItalic = () => editor.value?.chain().focus().toggleItalic().run()
const toggleUnderline = () => editor.value?.chain().focus().toggleUnderline().run()
const toggleBlockquote = () => editor.value?.chain().focus().toggleBlockquote().run()
const toggleBulletList = () => editor.value?.chain().focus().toggleBulletList().run()
const toggleOrderedList = () => editor.value?.chain().focus().toggleOrderedList().run()
const setParagraph = () => editor.value?.chain().focus().setParagraph().run()

const openLinkDialog = () => {
  if (!editor.value) return
  const existing = editor.value.getAttributes('link').href as string | undefined
  linkHref.value = existing ?? ''
  linkDialogOpen.value = true
}

const applyLink = () => {
  const trimmed = linkHref.value.trim()
  if (!editor.value) return
  if (!trimmed) {
    editor.value.chain().focus().unsetLink().run()
  }
  else {
    editor.value
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href: trimmed })
      .run()
  }
  linkDialogOpen.value = false
  linkHref.value = ''
}

const removeLink = () => {
  editor.value?.chain().focus().unsetLink().run()
  linkDialogOpen.value = false
  linkHref.value = ''
}

const openImageDialog = () => {
  imageSrc.value = ''
  imageAlt.value = ''
  imageDialogOpen.value = true
}

const insertImage = () => {
  const src = imageSrc.value.trim()
  if (!src || !editor.value) return
  editor.value.chain().focus().setImage({ src, alt: imageAlt.value.trim() }).run()
  imageDialogOpen.value = false
}

const openVideoDialog = () => {
  videoUrl.value = ''
  videoDialogOpen.value = true
}

const insertVideo = () => {
  const url = videoUrl.value.trim()
  if (!url || !editor.value) return
  editor.value
    .chain()
    .focus()
    .insertContent({ type: 'videoEmbed', attrs: { url } })
    .run()
  videoDialogOpen.value = false
}

const openEmbedDialog = () => {
  embedUrl.value = ''
  embedHtml.value = ''
  embedDialogOpen.value = true
}

const insertEmbed = () => {
  const url = embedUrl.value.trim()
  if (!url || !editor.value) return
  editor.value
    .chain()
    .focus()
    .insertContent({
      type: 'embed',
      attrs: { url, html: embedHtml.value.trim() },
    })
    .run()
  embedDialogOpen.value = false
}

const openFileDialog = () => {
  fileName.value = ''
  fileType.value = ''
  fileSize.value = 0
  fileDialogOpen.value = true
}

const onFilePicked = (event: Event) => {
  const input = event.target as HTMLInputElement
  const picked = input.files?.[0]
  if (!picked) return
  fileName.value = picked.name
  fileType.value = picked.name.includes('.') ? picked.name.split('.').pop()!.toLowerCase() : ''
  fileSize.value = picked.size
}

const insertFile = () => {
  const filename = fileName.value.trim()
  if (!filename || !editor.value) return
  editor.value
    .chain()
    .focus()
    .insertContent({
      type: 'file',
      attrs: {
        filename,
        filetype: fileType.value.trim(),
        size: fileSize.value,
      },
    })
    .run()
  fileDialogOpen.value = false
}
</script>

<template>
  <div class="tt-editor">
    <div v-if="editor" class="tt-toolbar">
      <div class="tt-group">
        <button type="button" :class="{ active: isActive('paragraph') }" title="Normaal" @click="setParagraph">
          P
        </button>
        <button type="button" :class="{ active: isActive('heading', { level: 1 }) }" title="Heading 1" @click="toggleHeading(1)">
          H1
        </button>
        <button type="button" :class="{ active: isActive('heading', { level: 2 }) }" title="Heading 2" @click="toggleHeading(2)">
          H2
        </button>
        <button type="button" :class="{ active: isActive('heading', { level: 3 }) }" title="Heading 3" @click="toggleHeading(3)">
          H3
        </button>
        <button type="button" :class="{ active: isActive('heading', { level: 4 }) }" title="Heading 4" @click="toggleHeading(4)">
          H4
        </button>
        <button type="button" :class="{ active: isActive('blockquote') }" title="Citaat" @click="toggleBlockquote">
          ❝
        </button>
      </div>

      <div class="tt-group">
        <button type="button" :class="{ active: isActive('bold') }" title="Bold" @click="toggleBold">
          <strong>B</strong>
        </button>
        <button type="button" :class="{ active: isActive('italic') }" title="Italic" @click="toggleItalic">
          <em>I</em>
        </button>
        <button type="button" :class="{ active: isActive('underline') }" title="Underline" @click="toggleUnderline">
          <u>U</u>
        </button>
      </div>

      <div class="tt-group">
        <button type="button" :class="{ active: isActive('bulletList') }" title="Opsomming" @click="toggleBulletList">
          •
        </button>
        <button type="button" :class="{ active: isActive('orderedList') }" title="Genummerd" @click="toggleOrderedList">
          1.
        </button>
      </div>

      <div class="tt-group">
        <button type="button" :class="{ active: isActive('link') }" title="Link" @click="openLinkDialog">
          🔗
        </button>
        <button type="button" title="Afbeelding" @click="openImageDialog">
          🖼
        </button>
        <button type="button" title="Video (YouTube/Vimeo)" @click="openVideoDialog">
          ▶
        </button>
        <button type="button" title="Embed" @click="openEmbedDialog">
          ⧉
        </button>
        <button type="button" title="Bestand" @click="openFileDialog">
          📎
        </button>
      </div>
    </div>

    <div v-if="linkDialogOpen" class="tt-popover">
      <input
        v-model="linkHref"
        type="url"
        placeholder="https://…"
        @keydown.enter.prevent="applyLink"
        @keydown.esc.prevent="linkDialogOpen = false"
      >
      <button type="button" @click="applyLink">
        Toepassen
      </button>
      <button v-if="isActive('link')" type="button" class="ghost" @click="removeLink">
        Verwijderen
      </button>
      <button type="button" class="ghost" @click="linkDialogOpen = false">
        Annuleren
      </button>
    </div>

    <div v-if="imageDialogOpen" class="tt-popover">
      <input v-model="imageSrc" type="url" placeholder="Afbeelding URL">
      <input v-model="imageAlt" type="text" placeholder="Alt-tekst">
      <button type="button" @click="insertImage">
        Invoegen
      </button>
      <button type="button" class="ghost" @click="imageDialogOpen = false">
        Annuleren
      </button>
    </div>

    <div v-if="videoDialogOpen" class="tt-popover">
      <input
        v-model="videoUrl"
        type="url"
        placeholder="YouTube of Vimeo URL"
        @keydown.enter.prevent="insertVideo"
        @keydown.esc.prevent="videoDialogOpen = false"
      >
      <button type="button" @click="insertVideo">
        Invoegen
      </button>
      <button type="button" class="ghost" @click="videoDialogOpen = false">
        Annuleren
      </button>
    </div>

    <div v-if="embedDialogOpen" class="tt-popover">
      <input
        v-model="embedUrl"
        type="url"
        placeholder="Embed URL"
      >
      <input
        v-model="embedHtml"
        type="text"
        placeholder="HTML-snippet (optioneel)"
      >
      <button type="button" @click="insertEmbed">
        Invoegen
      </button>
      <button type="button" class="ghost" @click="embedDialogOpen = false">
        Annuleren
      </button>
    </div>

    <div v-if="fileDialogOpen" class="tt-popover tt-popover--stack">
      <input type="file" aria-label="Bestand kiezen" @change="onFilePicked">
      <div class="tt-popover-row">
        <input v-model="fileName" type="text" placeholder="Bestandsnaam" aria-label="Bestandsnaam">
        <input v-model="fileType" type="text" placeholder="Type (bv. pdf)" aria-label="Bestandstype">
        <input v-model.number="fileSize" type="number" placeholder="Bytes" min="0" aria-label="Bestandsgrootte in bytes">
      </div>
      <div class="tt-popover-row">
        <button type="button" @click="insertFile">
          Invoegen
        </button>
        <button type="button" class="ghost" @click="fileDialogOpen = false">
          Annuleren
        </button>
      </div>
    </div>

    <EditorContent :editor="editor" class="tt-content" />
  </div>
</template>

<style scoped lang="scss">
.tt-editor {
  border: 1px solid #e5e5e5;
  border-radius: 8px;
  background: #fff;
  overflow: hidden;
}

.tt-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 8px 12px;
  border-bottom: 1px solid #e5e5e5;
  background: #fafafa;
  align-items: center;
}

.tt-group {
  display: inline-flex;
  gap: 3px;
  margin-right: 16px;

  button {
    padding: 4px 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
    font-size: 13px;
    line-height: 1.4;
    min-width: 32px;

    &:hover {
      background: #f0f0f0;
    }

    &.active {
      background: #e0e7ff;
      border-color: #818cf8;
      color: #3730a3;
    }
  }
}

.tt-popover {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 12px;
  border-bottom: 1px solid #e5e5e5;
  background: #fffbe6;

  input {
    flex: 1 1 200px;
    padding: 6px 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 13px;
  }

  button {
    padding: 6px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
    font-size: 13px;

    &.ghost {
      background: transparent;
    }

    &:hover {
      background: #f5f5f5;
    }
  }

  &--stack {
    flex-direction: column;
    align-items: stretch;
  }
}

.tt-popover-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tt-content {
  :deep(.ProseMirror) {
    min-height: 240px;
    padding: 16px 20px;
    outline: none;
    font-size: 15px;
    line-height: 1.6;

    > * + * {
      margin-top: 0.75em;
    }

    h1 { font-size: 1.8rem; font-weight: 700; }
    h2 { font-size: 1.5rem; font-weight: 700; }
    h3 { font-size: 1.25rem; font-weight: 600; }
    h4 { font-size: 1.1rem; font-weight: 600; }

    blockquote {
      border-left: 3px solid #c7c7c7;
      padding-left: 1rem;
      color: #555;
      font-style: italic;
    }

    ul, ol {
      padding-left: 1.5rem;
    }

    a {
      color: #2563eb;
      text-decoration: underline;
    }

    img {
      max-width: 100%;
      height: auto;
      border-radius: 6px;
    }

    .tt-file-block {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border: 1px solid #e5e5e5;
      border-radius: 8px;
      background: #fafafa;

      &.ProseMirror-selectednode {
        outline: 2px solid #818cf8;
      }

      .tt-file-icon {
        font-size: 22px;
      }

      .tt-file-name {
        font-weight: 600;
      }

      .tt-file-info {
        font-size: 12px;
        color: #777;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }
    }

    .tt-video-embed {
      display: flex;
      gap: 12px;
      padding: 12px 14px;
      border: 1px solid #e5e5e5;
      border-radius: 8px;
      background: #fafafa;
      align-items: center;

      &.ProseMirror-selectednode {
        outline: 2px solid #818cf8;
      }

      .tt-video-thumb {
        width: 120px;
        height: 70px;
        object-fit: cover;
        border-radius: 4px;
      }

      .tt-video-provider {
        font-weight: 600;
        font-size: 13px;
      }

      .tt-video-url {
        font-size: 12px;
        color: #777;
        word-break: break-all;
      }
    }

    .tt-embed-block {
      padding: 12px 14px;
      border: 1px dashed #c7c7c7;
      border-radius: 8px;
      background: #fafafa;

      &.ProseMirror-selectednode {
        outline: 2px solid #818cf8;
      }

      .tt-embed-label {
        font-weight: 600;
        font-size: 13px;
        margin-bottom: 4px;
      }

      .tt-embed-url {
        font-size: 12px;
        color: #777;
        word-break: break-all;
      }
    }

    p.is-editor-empty:first-child::before {
      content: 'Begin met typen…';
      color: #aaa;
      float: left;
      pointer-events: none;
      height: 0;
    }
  }
}
</style>
