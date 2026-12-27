# PDF Presenter View

Present PDF slides from VS Code. You get a presenter view with speaker notes, the next slide and a timer. The audience gets its own window with the slide only. A laser pointer can draw.

For people who give talks or teach with PDF slides and want to present them from VS Code.

![Presenter view: current slide, speaker note, next slide, timer and buttons](docs/images/presenter.png)

![Audience window: the slide only](docs/images/audience.png)

## Install

In VS Code, open the Extensions view and search for **PDF Presenter View** by `mueller-schoebel`. Or install it from the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=mueller-schoebel.pdf-presenter-view).

VS Code 1.101.0 or later is required.

## Start a presentation

- Open a PDF and press F5 or the play button, or right-click it in the Explorer and choose **Start Presentation**.
- Or run **PDF Presenter View: Start Presentation** from the Command Palette. With no PDF tab active, it lists the PDF files of your workspace, newest first.
- Drag the audience window to the projector and maximize it.

## Before your talk

- Use extended display mode. With mirrored displays the audience sees your presenter view, notes included.
- In a video call, share only the audience window, not your whole screen.
- Silence notifications, in your system and in VS Code (**Notifications: Toggle Do Not Disturb Mode**).
- Try your setup with the real screen and clicker.

## Speaker notes

Put a text file next to the PDF: the notes for `talk.pdf` are in `talk.notes.md`. A line `# Slide N` starts the notes of slide N. Save the file as UTF-8.

```markdown
# Slide 1

Say hello.

# Slide 3

Show the chart first.
```

- The notes file is read when the presentation starts. After you change it, start the presentation again.
- Notes are shown as plain text. Markdown is not rendered.
- A slide without a heading has no note. Without a notes file, the presenter view names the file it expects.
- Any other line that starts with `# ` is an error. So is a line that looks like a slide heading, such as `## Slide 2` or `#Slide 2`; `## Detail` and `#tag` are fine. So are a slide number that appears twice, `# Slide 0` and text before the first heading.
- If the file has an error or is not valid UTF-8, the presentation starts without notes. A warning names the file and the line, and the presenter view says so on every slide.
- Notes are shown in the presenter view only, never in the audience view.

## Keys

They work in both windows.

| Key | Action |
| --- | --- |
| Right, Down, Page Down, Space, Enter | Next slide |
| Left, Up, Page Up | Previous slide |
| Home, End | First, last slide |
| Shift+Down, Shift+Up | Scroll a long note down and up in the presenter view, from either window |
| Number, then Enter | Jump to that slide. Typed digits are dropped after 5 seconds or on a click. A held Enter jumps once. |
| B or `.` | Black screen on and off |
| L | Laser pointer on and off. Hold the mouse button to draw. |
| Esc | End the presentation |

For a presentation clicker the extension accepts Page Up, Page Down and `.`. No physical clicker has been tested.

## Limits

- The audience window keeps its title bar. There is no true full screen mode in the extension.
- The extension makes the audience window compact. If no VS Code window has the focus at that moment, or the new window does not get it, this step is skipped, sometimes without a warning, and the audience window keeps its tab bar. To hide it, click into the audience window and run **View: Toggle Window Compact Mode** from the Command Palette.
- No animations, transitions, video or audio. Slides are static pages, and links in them cannot be clicked.
- Fonts that a PDF does not embed are replaced. Japanese, Chinese and Korean text in such a PDF also depends on the fonts of your system. Embed the fonts to be sure.
- It needs files on disk. Virtual workspaces are not supported.
- A damaged or password-protected PDF cannot be shown. You get an error message.
- A single slide that cannot be drawn shows an error in the presenter view. The audience sees black.

## Privacy

No telemetry and no network access while running. The extension runs no code from your workspace, so it is enabled in untrusted workspaces (Restricted Mode).

## What is tested

Automated tests run in CI on `ubuntu-latest`, `windows-latest` and `macos-15-intel`, each with VS Code 1.101.0 and the newest stable version. They drive real VS Code windows, on Linux on a virtual display. One short run installs the packaged VSIX file.

One more run, automated and only once, on 2026-12-27: Windows 11, VS Code 1.151.1, remote "WSL: Ubuntu", with the content of the packaged VSIX. All 15 end-to-end scenarios of that day passed. Scenarios and changes added later did not run there.

Also automated and only once, on 2026-12-27: on Linux (WSL 2, virtual display) with VS Code 1.101.0 and 1.151.1, the packaged VSIX and the PDF viewer extension `tomoki1207.pdf` 1.2.2 installed. With the PDF open in that viewer, the presentation started with F5 (focus in the viewer or in the Explorer) and with the play button. In both versions, the first opening after the start showed the file as text; the viewer appeared after closing and opening it again. Other viewers are untested.

Not tested, neither by CI nor by a person:

- a real projector or a second screen
- a physical presentation clicker (CI sends the same keys)
- Apple Silicon Macs
- Remote development with SSH or containers, Codespaces and VS Code for the Web
- Restricted Mode

## Development

Node.js 22.13 or later is required. `make ci` runs the unit tests, the packaging and the end-to-end run. `make e2e` packages the VSIX file and runs only the end-to-end part: it downloads the oldest supported and the newest stable VS Code to `.vscode-test/` and drives them. On Linux the windows open on a virtual display (`xvfb-run`, Ubuntu package `xvfb`), never on your desktop; set `E2E_SHOW=1` to watch them. On macOS and Windows the windows are visible and take the focus.

For development, run `make setup` once, then press F5 in VS Code with no PDF tab active. It opens the folder `demo/`, which holds a demo deck with notes. How a release is made is described in [docs/releasing.md](docs/releasing.md). To contribute, read [CONTRIBUTING.md](CONTRIBUTING.md).

A project by [Müller & Schoebel Digital Partner](https://github.com/mueller-schoebel). MIT license. Licenses of bundled software are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
