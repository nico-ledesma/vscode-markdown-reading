# Changelog

## 1.3.0

- Add opt-in Copilot Chat typography with the selected prose font, 17 px text, and monospace fenced code blocks. Explicit chat settings take precedence.
- Add cross-platform serif, sans-serif, and monospace font fallbacks for Windows, macOS, and Linux.

## 1.2.0

- Approximate an 800px source reading width using advanced, bounded wrapping calibrated for each font style, while preserving explicit wrap-column settings.
- Open `.md` files in the built-in Markdown Editor by default, including in the Agents window; retain the text editor for Markdown diffs.
- Require VS Code 1.131 or newer for the Markdown Editor.

## 1.1.0

- Add a Serif/Sans-serif font preference shared by Markdown source and preview.
- Use Sitka Text with serif fallbacks by default, and Corbel first in sans-serif mode.
- Respect user and workspace preference scopes and restore prior managed font settings when the preference is reset.

## 1.0.0

- Initial Markdown source and preview typography defaults.
- Simplified Markdown source editor and a centered preview stylesheet.
