# Contributing

## Getting started

1. Fork and clone the repository.
2. Create a branch such as `feat/custom-layouts` or `fix/key-history`.
3. Make a focused change and update the README or `docs/` when behavior changes.
4. Open a pull request for review; do not push directly to `main`.

The app is plain HTML, CSS and JavaScript. Open `index.html` in a current browser to use it. No package installation or build step is required.

## Project conventions

- Keep the app dependency free unless a feature needs a library.
- Do not persist or transmit keypresses; history belongs to the active browser session.
- Prefer accessible native controls and preserve keyboard input support.
- Use conventional commits, such as `feat(layout): add a 65 percent preset` or `fix(audio): avoid clipping at full volume`.
- Document user visible changes in the README or the project docs.
