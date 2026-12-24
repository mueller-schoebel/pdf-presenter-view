# PDF Presenter View

Present PDF slides from VS Code: a presenter view with speaker notes, next slide and timer, a separate audience window, and a laser pointer that can draw.

**Status:** early version, not yet on the Marketplace. [docs/goal-marketplace.md](docs/goal-marketplace.md) lists what is missing for a first release.

## Start a presentation

- Open a PDF and press F5 or the play button, or right-click it in the Explorer and choose **Start Presentation**.
- Or run **PDF Presenter View: Start Presentation** from the Command Palette. With no PDF tab active, it lists the PDF files of your workspace, newest first.

## Speaker notes

Put a text file next to the PDF: the notes for `talk.pdf` are in `talk.notes.md`. A line `# Slide N` starts the notes of slide N.

```markdown
# Slide 1

Say hello.

# Slide 3

## Numbers

Show the chart first.
```

- Notes are shown as plain text. Markdown is not rendered.
- A slide without a heading has no note.
- Any other line that starts with `# ` is an error. So are a slide number that appears twice, `# Slide 0` and text before the first heading.
- If the file has an error, the presentation starts without notes. A warning names the file and the line.
- Notes are shown in the presenter view only, never in the audience view.

## Install from source

```bash
make setup
make package
code --install-extension *.vsix
```

`make ci` runs the unit tests, the end-to-end run and the packaging. `make e2e` runs only the end-to-end part: it downloads the oldest supported and the newest stable VS Code to `.vscode-test/`, opens real windows and drives them. On Linux the windows open on a virtual display (`xvfb-run`, Ubuntu package `xvfb`), never on your desktop; set `E2E_SHOW=1` to watch them. On macOS and Windows the windows are visible and take the focus. Screenshots are in `e2e/artifacts/`.

For development, press F5 in VS Code with no PDF tab active. It opens the folder `demo/`, which holds a demo deck with notes.

A project by [Müller & Schoebel Digital Partner](https://github.com/mueller-schoebel). MIT license.
