---
title: Project roadmap
tags:
  - roadmap
date: 2026-12-17
---

# Project roadmap

## First release — the desk scene

- Show a modeled 60% ANSI keyboard on a warm wooden desk, with the main screen kept quiet.
- Map physical keyboard events and pointer clicks to visible key movement, recorded switch audio and a fading key trail.
- Offer four recorded sound families with slight sample variation, volume control and a restrained RGB glow option.
- Keep recent key presses in memory for the open session only.

## Next — keyboard and sound packs

- Add keyboard presets (65%, TKL, full size) using declarative layout data and reusable 3D assets.
- Refine sound packs with additional licensed samples and key-specific spacebar, enter and modifier recordings.
- Add user-selectable keycap colors, case finishes, lighting modes and brightness.
- Improve scene framing and allow gentle camera orbit while keeping the desk as the visual anchor.

## Later — custom hardware and layouts

- Introduce a documented JSON format and editor for custom layouts.
- Generate keyboard geometry for user authored layouts when a prepared model is not available.
- Validate experimental Wooting WebHID travel on physical v1 and v2 keyboards, including rapid trigger and simultaneous partial presses.
- Keep the default behavior ephemeral. Consider optional local session export only if users ask for it.

## Technical direction

Keep the first release static and host it at the root of GitHub Pages; `/docs` remains reserved for documentation. Use a pinned Three.js module for the desk scene, with local licensed audio files. Treat layout and sound choices as data so new presets can be added without coupling them to input, rendering, audio and history.
