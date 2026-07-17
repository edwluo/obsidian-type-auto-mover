# Type Auto Mover

An [Obsidian](https://obsidian.md) plugin that automatically moves notes into a designated folder based on their frontmatter `type` field.

Define a set of `type → folder` rules in the plugin settings. Whenever a note's frontmatter `type` value matches a rule, the plugin moves it into the corresponding folder — either live as you edit (with a debounce delay to avoid conflicting with templating plugins like Templater) or in bulk via a command.

**Agent Native design**: the core move logic is decoupled from UI events and exposed through Obsidian's Command API, so it can be invoked by AI agents (e.g. Claude Code) or the command palette, not just by editing files manually. Settings are stored as plain declarative JSON (`data.json`) that can be read and edited directly.

## Installation

1. Download `main.js`, `manifest.json`, and `styles.css` (if present) from the latest release, or clone this repo and run `npm install && npm run build`.
2. Copy the built files into `<your-vault>/.obsidian/plugins/type-auto-mover/`.
3. Reload Obsidian and enable **Type Auto Mover** in Settings → Community plugins.

## Usage

1. Open **Settings → Type Auto Mover**.
2. Add one or more rules: a `type` value to match against a note's frontmatter (e.g. `[[Topic]]`), and the `folder` to move matching notes into.
3. Optionally set `Exclude folders` — folder-name substrings that, if present anywhere in a note's path, exempt it from being moved (useful for archives, templates, drafts, etc.).
4. Optionally adjust the debounce `Trigger delay` to avoid racing with other plugins that write frontmatter.
5. Use the command palette to run **Move current file by type rule** or **Scan all files and move by type rules** for one-off/bulk moves.

## Development

```bash
npm install
npm run dev    # watch mode, builds main.js with inline sourcemaps
npm run build  # type-check + production build (minified main.js)
```

## License

No license specified — all rights reserved by the author unless stated otherwise.
