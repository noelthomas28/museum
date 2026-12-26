# The Museum

A family museum of one man's sayings, live at https://noelthomas28.github.io/museum/ from the public repo `noelthomas28/museum`.

## Adding a quote when told one
1. `git pull` first. Quotes also arrive from the curator's form on a phone.
2. `node tools/collection.mjs add '{"quote":"...","when":"...","where":"...","note":"...","reality":"..."}'`
   Only `quote` is required. `reality` is what he actually does, shown on the back of the painting. `note` is one deadpan sentence in a curator's voice. Never invent facts about him.
3. `sh tools/publish.sh "Hang a new work"`

To edit or remove: `git pull`, `node tools/collection.mjs open`, change `private/collection.json`, `node tools/collection.mjs seal`, publish.

## Replacing a portrait
Four pictures: `resting` (entrance, 4:5), `advice` (behind the desk, 5:4, transparent), `bust` (the game, 4:5, transparent), `stamp` (postcards, 5:6, with its perforated edge and value already added).
1. The curator makes them with an image tool from real photos, using `private/portraits/new/PROMPTS.md`, and saves the originals in `private/portraits/new/`. Never draw or retouch his face yourself: give the curator a correction to paste in.
2. Crop and compress each to WebP (`cwebp` and `sips` are installed), about 500 KB for all four. If "transparent" came back as a plain or checkerboard background, remove it.
3. Put them in `private/portraits/` as `<name>.webp`, one file per name, and move the one it replaces to `private/portraits/old/`. Run `seal`. Check that the descriptions (`data-alt`) in `js/museum.js` still match.

## Testing
- `node tools/test.mjs` checks this folder with 1, 3 and 100 quotes and the curator's form, in under a minute. `quick` uses the real quotes only. `live` checks the published site, which updates about a minute after publishing.
- Then look at the pictures it saves. A stray "null" on a card and buttons hidden on a sideways phone both got past earlier tests.
- iPhone Safari can't be tested on this Mac. Ask the curator to look.

## Rules
- This repo is public. His name, the quotes, the portraits and the answer to the door may only appear inside `data/collection.json` and `data/portraits.json` (both encrypted) or `private/` (git-ignored). That includes comments, commit messages and this file. `tools/check.mjs` enforces it for files, not for commit messages.
- `data/collection.json` is the one true copy of the quotes; `private/` is a working copy. If `private/key.txt` is missing, run `open` with `ANSWER` set to the end of the sentence on the door.
- Portraits stay in their own file. The form downloads and re-uploads `data/collection.json` on every save, and GitHub's API stops returning a file's contents above 1 MB.
- `sh tools/publish.sh` is the only way to publish: it checks that every script parses and nothing personal is readable. A misplaced apostrophe once took the form down.
- The tone is a real museum taking itself completely seriously. Affectionate, never mean.
- Paintings are fixed by the quote and its `style` code. Changing how `js/paintings.js` draws changes pictures already on the wall.
- Anything saved through GitHub's API must name the no-reply `committer`, as `js/desk.js` does. Otherwise GitHub publishes the account's real email address.
