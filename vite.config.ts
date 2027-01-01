import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const date = Date.now()
const revision = process.env.GITHUB_SHA || date.toString(36)

export default defineConfig({
  base: './',
  build: { target: 'es2023', chunkSizeWarningLimit: 1500 },
  server: { host: '127.0.0.1' },
  define: { 'import.meta.env.VITE_REVISION': JSON.stringify(revision) },
  plugins: [{
    name: 'version-publiee',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ revision, date }) })
    },
    // Le contrôle reste exécutable même si un ancien HTML en cache pointe
    // vers un fichier JavaScript qui a disparu de GitHub Pages.
    transformIndexHtml() {
      return [{
        tag: 'script',
        attrs: { 'data-version': revision, 'data-date': String(date) },
        children: readFileSync(new URL('./tools/actualisation.js', import.meta.url), 'utf8'),
        injectTo: 'body'
      }]
    }
  }]
})
