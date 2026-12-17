---
title: Project roadmap
tags:
  - roadmap
date: 2026-12-17
---

# Project roadmap

## First release — interactive 60% playground

- Ship a self contained web app with a detailed, animated ANSI 60% board.
- Map ordinary keyboard events and pointer clicks to visible key animations.
- Offer four browser generated switch sound profiles with random timbre variation and a volume control.
- Keep a configurable recent key history in memory for the open session, with a reset action.
- Add a simple RGB lighting toggle and responsive desktop/mobile presentation.

## Next — keyboard and sound packs

- Add recorded sample packs for thocky, clacky, clicky and creamy switches, with licensing and attribution documented.
- Add more keyboard presets (TKL, 65%, full size) using declarative layout data and reusable 3D assets.
- Add user-selectable keycap colors, case colors, lighting modes and brightness.

## Later — custom hardware and layouts

- Introduce a layout editor/import format, such as a documented JSON schema for key sizes, positions and legends.
- Generate keyboard geometry for user-authored layouts when no preset model exists.
- Explore analog input via browser-supported Gamepad/HID APIs and validate Wooting support against real hardware and browser permissions.
- Keep the default behavior ephemeral. Consider optional local session export only if users ask for it.

## Technical direction

Keep the initial app static and dependency free. Treat keyboard layouts and sound presets as data so later presets can be added without coupling them to input, audio and history logic. Before adding a 3D engine or device-specific integration, compare the quality and compatibility gains against bundle size, permissions and maintenance cost.
