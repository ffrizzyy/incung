import type { JSONContent } from '@tiptap/core'
import {
  AlignmentType,
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  TextRun,
  UnderlineType,
} from 'docx'

const CDN = 'https://cdn.jsdelivr.net/gh/ffrizzyy/incung@v1.1.2/fonts/webfonts/'

const FONT_FACES = [
  ['Light', 300, 'normal'],
  ['LightItalic', 300, 'italic'],
  ['Regular', 400, 'normal'],
  ['Italic', 400, 'italic'],
  ['Bold', 700, 'normal'],
  ['BoldItalic', 700, 'italic'],
]
  .map(
    ([name, weight, style]) =>
      `@font-face{font-family:"Incung";src:url("${CDN}Incung-${name}.woff2") format("woff2");font-weight:${weight};font-style:${style};font-display:swap}`,
  )
  .join('\n')

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function safeFilename(title: string, ext: string): string {
  const clean = title
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 60)
  return (clean || 'incung') + ext
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function buildStandaloneHtml(title: string, bodyHtml: string, lang: string): string {
  return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
${FONT_FACES}
:root{--ink:#211E15;--muted:#6D6553;--ui:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif}
*{box-sizing:border-box}
body{margin:0;background:#F7F1E1;color:var(--ink);font-family:var(--ui);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{background:#fff;max-width:794px;margin:2rem auto;padding:64px 72px;min-height:1123px;box-shadow:0 0 0 1px #DED3B8}
.doc-body{font-family:"Incung",var(--ui);font-size:1.55rem;line-height:1.75;color:var(--ink)}
.doc-body>:first-child{margin-top:0}
.doc-body p{margin:0 0 .75em}
.doc-body h1,.doc-body h2,.doc-body h3{font-family:"Incung",var(--ui);font-weight:700;line-height:1.35;margin:1.1em 0 .5em}
.doc-body h1{font-size:2.45rem}
.doc-body h2{font-size:2rem}
.doc-body h3{font-size:1.75rem}
.doc-body ul,.doc-body ol{margin:0 0 .75em;padding-left:1.4em}
.doc-body li{margin:0 0 .2em}
.doc-body li p{margin:0}
.doc-body .latin-run{font-family:var(--ui);font-size:.72em;letter-spacing:0}
.doc-body strong{font-weight:700}
.doc-body em{font-style:italic}
.doc-body u{text-decoration:underline;text-underline-offset:.15em}
@page{size:A4;margin:20mm}
@media print{
  body{background:#fff}
  .page{max-width:none;margin:0;padding:0;min-height:0;box-shadow:none}
  .doc-body p,.doc-body li{font-size:15pt}
  .doc-body h1{font-size:24pt}
  .doc-body h2{font-size:19pt}
  .doc-body h3{font-size:16pt}
}
</style>
</head>
<body>
<main class="page">
<div class="doc-body">${bodyHtml}</div>
</main>
</body>
</html>
`
}

export function exportHtmlFile(title: string, bodyHtml: string, lang: string) {
  const html = buildStandaloneHtml(title, bodyHtml, lang)
  downloadBlob(
    new Blob([html], { type: 'text/html;charset=utf-8' }),
    safeFilename(title, '.html'),
  )
}

interface RunStyle {
  incung: number
  latin: number
}

const BODY_STYLE: RunStyle = { incung: 32, latin: 23 }
const HEADING_STYLES: Record<number, RunStyle> = {
  1: { incung: 50, latin: 36 },
  2: { incung: 42, latin: 30 },
  3: { incung: 36, latin: 26 },
}

const ORDERED_REF = 'incung-ordered'

interface ListStyle {
  kind: 'bullet' | 'ordered'
  level: number
  instance?: number
}

interface InlineMarkState {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  latin?: boolean
}

function runsFromInline(
  nodes: JSONContent[] | undefined,
  style: RunStyle,
  forceBold: boolean,
): TextRun[] {
  const runs: TextRun[] = []
  if (!nodes) return runs
  for (const node of nodes) {
    if (node.type === 'hardBreak') {
      runs.push(new TextRun({ break: 1 }))
      continue
    }
    if (node.type !== 'text' || !node.text) continue
    const marks: InlineMarkState = {}
    for (const m of node.marks || []) {
      if (m.type === 'bold') marks.bold = true
      else if (m.type === 'italic') marks.italic = true
      else if (m.type === 'underline') marks.underline = true
      else if (m.type === 'latin') marks.latin = true
    }
    const latin = !!marks.latin
    runs.push(
      new TextRun({
        text: node.text,
        font: latin ? 'Arial' : 'Incung',
        size: latin ? style.latin : style.incung,
        bold: forceBold || !!marks.bold,
        italics: !!marks.italic,
        underline: marks.underline ? { type: UnderlineType.SINGLE } : undefined,
        color: '211E15',
      }),
    )
  }
  return runs
}

function alignmentFor(node: JSONContent): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  const a = node.attrs?.textAlign
  if (a === 'center') return AlignmentType.CENTER
  if (a === 'right') return AlignmentType.RIGHT
  if (a === 'justify') return AlignmentType.JUSTIFIED
  return undefined
}

function paragraphBlock(
  node: JSONContent,
  list: ListStyle | undefined,
  headingLevel?: number,
): Paragraph {
  const style = headingLevel ? HEADING_STYLES[headingLevel] || BODY_STYLE : BODY_STYLE
  let runs = runsFromInline(node.content, style, !!headingLevel)
  if (!runs.length) {
    runs = [new TextRun({ text: '', font: 'Incung', size: style.incung, color: '211E15' })]
  }
  const isHeading = headingLevel !== undefined
  const spacing = isHeading
    ? { before: headingLevel === 1 ? 320 : 260, after: 140 }
    : { before: 0, after: list ? 80 : 140 }
  const common = {
    children: runs,
    alignment: alignmentFor(node),
    spacing,
  }
  if (isHeading && headingLevel) {
    const heading =
      headingLevel === 1
        ? HeadingLevel.HEADING_1
        : headingLevel === 2
          ? HeadingLevel.HEADING_2
          : HeadingLevel.HEADING_3
    return new Paragraph({ ...common, heading })
  }
  if (list) {
    const level = Math.min(list.level, 8)
    if (list.kind === 'bullet') return new Paragraph({ ...common, bullet: { level } })
    return new Paragraph({ ...common, numbering: { reference: ORDERED_REF, level, instance: list.instance } })
  }
  return new Paragraph(common)
}

function blocksToParagraphs(
  nodes: JSONContent[] | undefined,
  list?: ListStyle,
  orderedInstances = { next: -1 },
): Paragraph[] {
  const out: Paragraph[] = []
  if (!nodes) return out
  for (const node of nodes) {
    switch (node.type) {
      case 'paragraph':
        out.push(paragraphBlock(node, list))
        break
      case 'heading':
        out.push(paragraphBlock(node, undefined, Number(node.attrs?.level) || 1))
        break
      case 'bulletList':
      case 'orderedList': {
        const level = list ? list.level + 1 : 0
        const kind: ListStyle['kind'] = node.type === 'orderedList' ? 'ordered' : 'bullet'
        const instance =
          kind === 'ordered'
            ? (list?.instance ?? ++orderedInstances.next)
            : undefined
        for (const item of node.content || []) {
          if (item.type !== 'listItem') continue
          for (const child of item.content || []) {
            if (child.type === 'paragraph') out.push(paragraphBlock(child, { kind, level, instance }))
            else if (child.type === 'heading')
              out.push(paragraphBlock(child, undefined, Number(child.attrs?.level) || 1))
            else if (child.type === 'bulletList' || child.type === 'orderedList') {
              out.push(...blocksToParagraphs([child], { kind, level, instance }, orderedInstances))
            }
          }
        }
        break
      }
      default:
        break
    }
  }
  return out
}

export async function exportDocxFile(title: string, content: JSONContent) {
  const paragraphs = blocksToParagraphs(content.content)
  if (!paragraphs.length) paragraphs.push(new Paragraph({ children: [new TextRun({ text: '' })] }))
  const doc = new Document({
    creator: 'Incung Writer',
    title,
    description: title,
    numbering: {
      config: [
        {
          reference: ORDERED_REF,
          levels: [0, 1, 2, 3].map((level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.LEFT,
            style: {
              paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } },
            },
          })),
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 },
          },
        },
        children: paragraphs,
      },
    ],
  })
  const blob = await Packer.toBlob(doc)
  downloadBlob(blob, safeFilename(title, '.docx'))
}
