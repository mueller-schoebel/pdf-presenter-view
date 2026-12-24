# Goal: first release on the VS Code Marketplace

## Where we start

The code works for its authors on Windows with WSL: unit tests pass, two windows show the PDF. Not yet confirmed by a human in real VS Code: keyboard and clicker in both windows, Esc, F5 and the play button on PDF tabs, restarting while the audience window has focus.

The code still carries assumptions of the private pipeline it came from.

## Done means

1. **Useful for strangers**
   - Speaker notes can be written without our pipeline: a documented, simple file next to the PDF. The existing `notizen.json` format may stay as an import or be replaced.
   - The list of presentations does not depend on the Markdown front matter field `doctyp`.
   - All UI texts, identifiers, tests, docs and the demo deck are in English. No message mentions `make doc`.
2. **Trustworthy**
   - `make ci` is green in GitHub Actions on Linux, Windows and macOS.
   - The minimum VS Code version in `package.json` is tested or raised.
   - Moving the audience window does not rely on luck (today: fixed delays).
3. **Publishable**
   - README with screenshots, limits (the audience window keeps its title bar) and tested platforms. CHANGELOG, icon, categories, keywords.
   - The extension name is free on the Marketplace.
   - A release workflow publishes from a tag. Check the current Microsoft documentation for how publishing authenticates; do not rely on memory.
   - Also check whether to publish to Open VSX.
4. **Published**, or everything is ready and only the human steps are left, listed exactly (publisher account, sign-in or token, final hand test).

## Not in scope

Editing slides, rendering Markdown, `.pptx`, animations, true full screen, a paid version, telemetry.

## Notes

- Publisher ID in `package.json`: `mueller-schoebel`. It has to be created by a human.
- The authors may have the earlier private build installed (`praesentier-extension`). Uninstall it before testing, so it is clear which extension is running.
- Speaker notes are the sensitive part: whatever changes, a test must prove they never reach the audience view.
