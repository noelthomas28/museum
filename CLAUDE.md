# The Museum

A family museum of one man's sayings, live at https://noelthomas28.github.io/museum/ from the public repo `noelthomas28/museum`.

## Adding a quote when told one
1. `git pull` first. Quotes also arrive from the curator's form on a phone.
2. `node tools/collection.mjs add '{"quote":"...","when":"...","where":"...","note":"...","reality":"..."}'`
   Only `quote` is required. `reality` is what he actually does, shown on the back of the painting. `note` is one deadpan sentence in a curator's voice. Never invent facts about him.
3. `sh tools/publish.sh "Hang a new work"`

To edit or remove: `git pull`, `node tools/collection.mjs open`, change `private/collection.json`, `node tools/collection.mjs seal`, publish.

## Rules
- This repo is public. His name, the quotes, the portraits and the answer to the door may only appear inside `data/collection.json` (encrypted) or `private/` (git-ignored). That includes comments, commit messages and this file. `tools/check.mjs` enforces it for files, not for commit messages.
- `data/collection.json` is the one true copy; `private/` is a working copy. If `private/key.txt` is missing, run `open` with `ANSWER` set to the end of the sentence on the door.
- The four portraits are drawn by `private/portraits/make.mjs`. After changing them, run it, then `seal`.
- The tone is a real museum taking itself completely seriously. Affectionate, never mean.
- Paintings are fixed by the quote and its `style` code. Changing how `js/paintings.js` draws changes pictures already on the wall.
- Anything saved through GitHub's API must name the no-reply `committer`, as `js/desk.js` does. Otherwise GitHub publishes the account's real email address.
