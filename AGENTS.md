# Project guidance

## Purpose

`keeb.test` is a browser based keyboard tester and sound playground. The current version focuses on a 61 key ANSI 60% layout, pointer and physical keyboard input, procedural switch sounds, session only key history and RGB style flashes.

## Stack

- Plain HTML, CSS and JavaScript. The app is static and has no build step, package manager or runtime dependencies.
- Web Audio API synthesizes the current sounds; do not describe them as recorded switch samples.
- `docs/` contains Obsidian flavored markdown built by the existing nebula-md GitHub Pages workflow.

## Project structure

- `index.html`: app structure and accessible controls
- `style.css`: responsive visuals and CSS 3D keyboard presentation
- `app.js`: layout data, input handling, audio, history and lighting behavior
- `docs/`: project documentation and roadmap

## Product constraints

- Keep keypress history in memory only. Do not add analytics or transmit key input.
- Browser keyboard events provide logical key values, not analog travel. Treat Wooting or other analog support as unimplemented until verified with real hardware and browser APIs.
- Keep layout and sound definitions data driven as additional presets are introduced.
- Preserve keyboard accessibility, labels for controls and a usable mobile layout.
- Keep the app dependency free unless a specific feature clearly benefits from a dependency.

## Development

Open `index.html` directly in a current browser. A static file server can also be used. Sound begins after a user gesture because of browser autoplay restrictions.

There is no app build step or automated test suite yet. If one is added, pin any required tool versions in `.tool-versions` first and document the command here and in the README.

## Workflow

- Use a feature branch and pull request; do not push directly to `main`.
- Use conventional commit messages, for example `feat(audio): add sample based switch sounds`.
- Update `docs/roadmap.md` when project priorities materially change.
