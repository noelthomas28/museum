# The Museum

A small private museum of things one man has said. Entry by finishing the sentence: https://noelthomas28.github.io/museum/

Plain HTML, CSS and JavaScript, with no build step. Everything personal lives encrypted in `data/collection.json`.

- `node tools/serve.mjs` previews it at http://localhost:4173. The curator's form saves to memory only there, with the token `test-token`.
- `sh tools/publish.sh "What changed"` checks that nothing personal is readable, then publishes.
