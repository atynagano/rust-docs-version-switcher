# Rust Docs Version Switcher

Browse the Rust standard library documentation for stable, beta, nightly, and historical releases. Switching versions keeps the documentation path, query string, and section anchor. Navigation inside the viewer updates the address bar and version selector.

[Open Rust Docs Version Switcher](https://atynagano.github.io/rust-docs-version-switcher/)

The viewer fetches HTML from `doc.rust-lang.org` and renders it with scripts disabled. If the browser cannot fetch the HTML, the viewer embeds the official page directly. In this mode, links inside the page do not update the switcher's address or version selector. Use **Open official page** if a page is unavailable in the viewer or you need Rustdoc's full search and settings. The optional [userscript](https://atynagano.github.io/rust-docs-version-switcher/rust-docs.user.js) adds a version selector directly to Rustdoc pages.

## Development

Run `python -m http.server 8767 --bind 127.0.0.1` from the repository root and open `http://127.0.0.1:8767/`. Run `node check.cjs` to check version selection and navigation. GitHub Pages serves the repository root from `main`.
