# Changelog

## 0.1.2

- Typed digits are dropped after 5 seconds and on a click, so a stray digit no longer turns a later Enter into a jump.
- A held B, `.` or L key toggles once.
- Holding Enter after a number jumps once. Before, it went on past the target slide.
- Shift+Down and Shift+Up scroll a long note in the presenter view, from either window, and never turn a slide. Before, the keyboard could not reach the end of a note.
- A line such as `## Slide 2` or `#Slide 2` in the notes file is now an error with its line number. Before, its text was silently shown on the previous slide.
- A notes file that is not valid UTF-8 gives a warning. Before, it was shown garbled.
- A notes file that cannot be used is named in the presenter view on every slide. Before, only a notification said so, and each slide looked as if it had no note.
- Without a notes file, the presenter view names the file it expects.

## 0.1.1

- Images in JPEG 2000 format, as scanned PDFs often use, are no longer blank slides.
- PDF.js, which draws the slides, is updated from 4.10 to 6.5.
- The views can no longer read the folder of the PDF, which holds the notes file. The extension reads the PDF and passes it to them.
- A slide that cannot be rendered no longer leaves the previous slide on screen. The presenter view shows an error, the audience view stays black.

## 0.1.0

First release.

- Presenter view with speaker notes, next slide, timer and buttons.
- Audience view in its own window.
- Keyboard and clicker keys, black screen, jump to a slide.
- Laser pointer that can draw.
- Speaker notes from a text file next to the PDF.
- A damaged or password-protected PDF gives one error message, without an audience window.
- Declared as not supported in virtual workspaces.
