# Roc

A handcrafted SVG icon library with React, Svelte, and sprite outputs. Every icon ships in 4 styles (outline, solid, duotone, sharp) — optimized with SVGO, built with a single Node.js script.

**[Browse all icons](https://roc.haplab.com)**

## Install

```bash
npm install @marcusv/roc
```

Requires Node.js 22+. The only runtime dependency is `svgo`.

## Quick Start

### React

```jsx
import { Home, Bell, Search } from '@marcusv/roc/react/outline';

function App() {
  return (
    <nav>
      <Home size={20} className="text-gray-500" />
      <Bell size={20} />
      <Search size={16} /> {/* stroke auto-adjusts to 1.75 at ≤16px */}
    </nav>
  );
}
```

Each style has its own entry point:

```jsx
// Single style
import { Home } from '@marcusv/roc/react/outline';
import { Home } from '@marcusv/roc/react/solid';
import { Home } from '@marcusv/roc/react/duotone';
import { Home } from '@marcusv/roc/react/sharp';
```

Stroked icons (outline, duotone, sharp) accept a `strokeWidth` prop. Default stroke width adjusts automatically: `1.75` at 16px, `1.5` at 20px+.

### Svelte

```svelte
<script>
  import Home from '@marcusv/roc/svelte/outline/Home.svelte';
  import Bell from '@marcusv/roc/svelte/solid/Bell.svelte';
</script>

<Home size={24} class="icon" />
<Bell size={20} />
```

### HTML / Sprite

Copy `dist/sprite.svg` to your public directory, then reference icons by symbol ID:

```html
<svg width="24" height="24" class="text-gray-700">
  <use href="/sprite.svg#home-outline" />
</svg>
```

Symbol IDs follow the `{name}-{style}` pattern (e.g. `bell-solid`, `search-duotone`).

### Raw SVGs

Optimized SVGs are available at `dist/svg/{style}/{name}.svg` for direct use in any framework or tool.

### Metadata

```js
import metadata from '@marcusv/roc/metadata';
// { icons: [...], categories: [...], total: N }
```

### Duotone

Duotone icons use a CSS custom property for the background layer. Define it once:

```css
:root {
  --color-duotone-fill: rgba(94, 106, 210, 0.15);
}
```

## Styles

| Style | Description |
|-------|-------------|
| **outline** | Stroke-based with rounded caps and joins |
| **solid** | Filled shapes using `currentColor` |
| **duotone** | Tinted background layer + outline strokes |
| **sharp** | Angular geometry with miter joins and butt caps |

## Development

```bash
npm install
npm run build        # Full pipeline: SVGO + React + Svelte + sprite + demo
npm run preview      # Open demo page in browser
npm run dev          # Watch mode — rebuilds on SVG changes
npm run deploy       # Build + deploy demo to roc.haplab.com
```

Individual stages: `npm run build:svg`, `build:react`, `build:svelte`, `build:sprite`, `build:demo`.

Commit subjects in this repo use short sentence-style imperatives such as `Add search icon` or `Update README`.
To install the tracked local hook, run `npm run hooks:install`.
The hook normalizes only the subject line by trimming extra whitespace, converting common `feat:`/`fix:`/`docs:` prefixes to sentence style, capitalizing a plain lowercase leading word, and removing a trailing `.` or `!`.
If Git adds a commented help block, the hook leaves that block alone and still preserves commit bodies and trailers.
Auto-generated `Merge`, `Revert`, `fixup!`, and `squash!` messages are skipped.
Run `npm run test:commit-message` to verify the normalizer manually.

## Adding Icons

See [AGENTS.md](AGENTS.md) for the SVG style guide. The release workflow has two steps:

1. Create 4 SVGs in `src/svg/{outline,solid,duotone,sharp}/icon-name.svg`
2. Run `npm run release:icons`

That command discovers the changed icon, adds metadata defaults, validates all four variants, rebuilds the package and preview, runs the package checks, chooses the next version, commits, tags, publishes to npm, deploys the public preview, and pushes the release. Authentication uses `ROC_NPM_TOKEN` first, then `NPM_TOKEN`, from the environment or `~/.secrets`. Run `npm run release:icons -- --help` to see metadata overrides, `--check`, `--dry-run`, and release options.

## License

MIT
