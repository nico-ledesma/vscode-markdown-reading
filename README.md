# Markdown Comfort

A reading-first configuration for Visual Studio Code, designed for reviewing Markdown specifications, documentation, and AI-generated plans without changing the way source code is displayed.

## Features

- Comfortable typography for both Markdown source and rendered preview: 17px, 1.7 line height, and a choice of serif (Sitka Text) or sans-serif (Corbel).
- Markdown source wraps at 120 columns, with line numbers, the minimap, and the current-line highlight disabled.
- A centered, 800px-wide preview with generous margins and paragraph spacing.
- Monospace code in the preview, independent of the prose font.
- No external runtime dependencies, network requests, or color-theme changes.

The fonts are resolved from your system. Serif mode uses Sitka Text, then Georgia or the system serif font. Sans-serif mode uses Corbel, then Candara, Segoe UI, or the system sans-serif font. Code blocks fall back to the system monospace font when Cascadia Mono is unavailable.

## Installation

Install **Markdown Comfort** from the VS Code Extensions view or run:

```sh
code --install-extension nico-ledesma.markdown-comfort
```

Open any Markdown file to use the source-editor settings. Press `Ctrl+Shift+V` (Windows/Linux) or `Cmd+Shift+V` (macOS) to open the built-in Markdown preview.

## Customization

### Serif or sans-serif

Search for **Markdown Comfort: Font Style** in the Settings UI, or add the following to your settings JSON:

```json
{
    "markdownComfort.fontStyle": "sans-serif"
}
```

The default is `serif`. Choosing `sans-serif` uses Corbel in both the Markdown source editor and the built-in preview. Set the preference at the User level for all projects, or at the Workspace level for one project. The extension updates only the corresponding native Markdown font settings at that same scope.

If you have not set an explicit preference, Markdown Comfort will not rewrite your existing custom font settings. An explicit preference is applied on startup and when that preference changes. Resetting it restores the previous font values where they have not been independently changed. Reset the preference before uninstalling if you want those previous values restored.

### Other editor settings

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

The extension uses declarative defaults and a small JavaScript entry point to synchronize the font preference. Make changes in `package.json`, `markdown-preview.css`, or `fontSettings.js`.

To build and test a VSIX locally (Node.js 22+):

```sh
node --test
npx --yes @vscode/vsce@4.1.1 package --no-dependencies
code --install-extension markdown-comfort-1.1.0.vsix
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

Once the policy is configured, publish a new version by running the **Publish to Marketplace** workflow manually from the default branch, or push a tag matching the version in `package.json`. For subsequent releases, update the version in `package.json` and `CHANGELOG.md` before publishing. Do not publish the same version twice.

See the [VS Code publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) for details.

## License

MIT.
