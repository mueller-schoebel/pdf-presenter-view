# PDF Presenter View

Present PDF slides from VS Code: a presenter view with speaker notes, next slide and timer, a separate audience window, and a laser pointer that can draw.

**Status:** early version, not yet on the Marketplace. The user interface is still German, and speaker notes need a `<name>.notizen.json` file next to the PDF. [docs/goal-marketplace.md](docs/goal-marketplace.md) lists what is missing for a first release.

## Run it

```bash
make setup
make package
code --install-extension *.vsix
```

For development, press F5 in VS Code. It opens the demo deck in `demo/`.

A project by [Müller & Schoebel Digital Partner](https://github.com/mueller-schoebel). MIT license.
