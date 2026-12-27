import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'

const port = Number(process.env.PORT || 5173)
const contentTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8'
}
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const path = url.pathname === '/' ? '/index.html' : url.pathname
  try {
    const type = contentTypes[extname(path)]
    if (!type || !/^\/(pkg\/)?[\w.-]+$/.test(path)) throw Error()
    const file = await readFile(new URL('./public' + path, import.meta.url))
    res.writeHead(200, {
      'Content-Type': type,
      'Cache-Control':'no-cache'
    }).end(file)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port,'127.0.0.1',() => console.log('Ravine at http://127.0.0.1:' + port))
