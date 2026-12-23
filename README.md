# Profile Tier Preview

Install this plugin in Revenge by pasting this URL into **Install a plugin**:

```text
https://raw.githubusercontent.com/wladekmarej-cell/Pv8c/main/
```

Revenge fetches `manifest.json` and the manifest's `main` file relative to that URL. Use the raw-content URL above, not the GitHub repository page URL (`https://github.com/wladekmarej-cell/Pv8c/`).

The build workflow compiles `src/index.ts` to `dist/index.js`, updates the manifest's `hash`, and publishes both files to `main`.
