# Markdown Comfort

A reading-first configuration for Visual Studio Code, designed for reviewing Markdown specifications, documentation, and AI-generated plans without changing the way source code is displayed.

## Features

- Comfortable typography for both Markdown source and rendered preview: 17px, 1.7 line height, and a font stack beginning with Sitka Text.
- Markdown source wraps at 120 columns, with line numbers, the minimap, and the current-line highlight disabled.
- A centered, 800px-wide preview with generous margins and paragraph spacing.
- Monospace code in the preview, independent of the prose font.
- No JavaScript, runtime dependencies, network requests, or color-theme changes.

The fonts are resolved from your system. Sitka Text, Corbel, and Candara are included in Windows 11; other systems fall back to their sans-serif font if none is installed. Code blocks fall back to the system monospace font when Cascadia Mono is unavailable.

## Installation

Once published, install **Markdown Comfort** from the VS Code Extensions view or run:

```sh
code --install-extension nico-ledesma.markdown-comfort
```

Open any Markdown file to use the source-editor settings. Press `Ctrl+Shift+V` (Windows/Linux) or `Cmd+Shift+V` (macOS) to open the built-in Markdown preview.

## Customization

The extension contributes configuration defaults, so your explicit user or workspace settings can override them. For example:

```json
{
    "[markdown]": {
        "editor.wordWrapColumn": 100
    },
    "markdown.preview.fontSize": 19
}
```

Remove any existing setting you want the extension to manage, or leave it in place if you prefer your own value.

The preview stylesheet is bundled using `markdown.previewStyles`, so it applies across workspaces without needing `markdown.styles` or a project-local CSS file. Any stylesheet you explicitly configure via `markdown.styles` is loaded after it. The bundled CSS targets the built-in Markdown Preview, not third-party or experimental inline Markdown editors.

## Development

This extension is entirely declarative. Make changes in `package.json` and `markdown-preview.css`.

To build and test a VSIX locally (Node.js 22+):

```sh
npx --yes @vscode/vsce@4.1.1 package --no-dependencies
code --install-extension markdown-comfort-1.0.0.vsix
```

Reload VS Code after installing. Try a Markdown file in the normal source editor and the built-in preview, and verify that your non-Markdown files remain unchanged.

## Publication (maintainers)

The `publish.yml` GitHub Actions workflow uses Marketplace Trusted Publishing (OIDC), so no PAT is stored in GitHub.

First create a publisher at [Marketplace publisher management](https://marketplace.visualstudio.com/manage/publishers/). The publisher ID must match `publisher` in `package.json`.

Under the publisher's **Trusted Publishing** settings, create a policy with:

| Field | Value |
| --- | --- |
| Policy name | Markdown Reading (existing policy), or any descriptive name |
| Repository owner | `nico-ledesma` |
| Repository | `vscode-markdown-reading` |
| Workflow | `publish.yml` |
| Environment | Leave empty |

Once the policy is configured, publish version 1.0.0 by running the **Publish to Marketplace** workflow manually from the default branch, or push a matching version tag (`v1.0.0`). For subsequent releases, update the version in `package.json` and `CHANGELOG.md`, commit, and push a matching tag. Do not publish the same version twice.

See the [VS Code publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) for details.

## License

MIT.
