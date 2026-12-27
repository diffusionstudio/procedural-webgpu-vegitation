// Wrap the same entry point, bindings and WASM as the server in a single
// offline module. No browser flags or network requests are needed in Chrome.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const [html, preview, entry, bindings, wasm] = await Promise.all([
  readFile('public/index.html', 'utf8'),
  readFile('public/preview.webp'),
  readFile('public/main.js', 'utf8'),
  readFile('public/pkg/ravine.js'),
  readFile('public/pkg/ravine_bg.wasm')
])

const tag = '<script type="module" src="./main.js"></script>'
const path = "'./pkg/ravine.js'"
assert(html.includes(tag) && entry.includes(path) && entry.includes('await init()'))
const source = entry
  .replace(path, () => `'data:text/javascript;base64,${bindings.toString('base64')}'`)
  .replace('await init()', () => `await init({ module_or_path: Uint8Array.from(atob('${wasm.toString('base64')}'), c => c.charCodeAt(0)) })`)

await mkdir('target', { recursive: true })
const offline = html
  .replace('./preview.webp', () => `data:image/webp;base64,${preview.toString('base64')}`)
  .replace(tag, () => `<script type="module">\n${source}</script>`)
await writeFile('target/Ravine.html', offline)
