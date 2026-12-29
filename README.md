# Pin 13

A guide for the Arduino Uno R3 starter kit. 29 lessons (one per part, a few more for LEDs), 12 projects,
a free lab, C++ notes and a guide for the real board. Everything runs in the browser. No server, no accounts, no build step.

## Live site

https://phil-g-m21.github.io/Learn-Arduino/

If that address shows a 404, Pages is not switched on yet: open Settings, then Pages, choose
"Deploy from a branch", pick `main` and `/ (root)`, and save. It takes a minute or two.
Every later push to `main` updates the site by itself.

## Try it on your own computer

Double-clicking `index.html` will not work, because browsers block JavaScript modules on `file://`.
In VS Code install the Live Server extension and press "Go Live", or run this in the folder:

    python -m http.server

and open http://localhost:8000

## Change things

| What | Where |
|---|---|
| Name of the site, footer link | `js/config.js` (also the `<title>` and description in `index.html`) |
| Lesson text, code, challenges, quizzes | `js/lessons.js` |
| Projects | `js/projects.js` |
| Real board page and C++ page | `js/pages.js` |
| A part's legs, wiring steps, behaviour | `js/parts.js` |
| A part's 3D model | `js/models.js` |
| Libraries the simulator knows | `js/arduino.js` |
| The C++ compiler | `js/cpp.js` |
| Colours, fonts, layout | `css/style.css` |

To add a lesson, copy one in `js/lessons.js`, give it a new `id`, and list its `parts`. The 3D bench and the
wiring steps are worked out from that list. `sol` is a list of [find, replace] pairs applied to `code`, and it
must match the code exactly.

## What the simulator does not do

It understands the C++ the lessons need: types with real sizes, arrays, structs, enums, functions, loops, String.
It does not do classes, pointers, interrupts or templates, and it only knows the libraries used in the lessons.
It checks which pins are joined to what, not exact currents, so it will not tell you that a part would overheat.

## Credits

three.js (MIT), pixel font from oled-font-5x7 (MIT), Barlow and Red Hat Mono fonts (SIL Open Font License).
Not connected to Arduino. "Arduino" is a trademark of Arduino SA.
