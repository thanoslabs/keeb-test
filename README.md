# Keebs

A fun, cozy keyboard testing playground.

Try different keyboard layouts and switch sounds in your browser. Type on your own keyboard or click the 3D keys to see each press light up.

**Live app:** [thanoslabs.github.io/keeb-test](https://thanoslabs.github.io/keeb-test/) (once the Pages deploy completes). Project docs live under [`/docs`](https://thanoslabs.github.io/keeb-test/docs/).

## Try it locally

Open `index.html` from a static file server. The scene loads Three.js and the GLB locally, and sound begins after your first key press to follow browser autoplay rules. Keyboard input remains in memory for the open tab only.

## First release

- A modeled 3D charcoal keyboard on a procedural oak desk, with clickable keys and matching physical key input
- Four recorded switch sound families, with small sample and pitch variation
- An understated settings panel for sound, volume and RGB glow
- An evenly spaced key trail with a spacebar symbol (␣), configurable above or below the keyboard or hidden. Older presses fade at a uniform size and the newest press is emphasized
- Session only key history and responsive desktop/mobile framing

The 3D scene uses a local copy of Three.js r187, so it does not depend on a third-party script CDN. Recorded samples are from [kbsim](https://github.com/tplai/kbsim) under the MIT License; see [audio attribution](assets/sounds/LICENSE.md). Standard keyboard events provide digital input. Compatible Wooting devices can optionally supply analog depth via WebHID.

See [the project roadmap](docs/roadmap.md) for upcoming keyboard presets, custom layouts and hardware integration.


## Keyboard models

Choose a layout in Settings. The 60% layout is the default. The browser loads only the selected board and remembers the choice on this device.

The 42-key Corne split uses a QWERTY base layer with Space on the left thumb and Enter on the right. Its left display estimates WPM from the last six seconds of letters, punctuation and spaces, counting five characters per word. The right display shows activity in half-second intervals. Clear key trail resets both displays.

Regenerate [the Corne model](assets/corne.glb) from [its layout](model/corne.py) with `blender -b --factory-startup -P model/build.py -- corne final`.

| ANSI layout | Keys | Blender | Web model | Render |
| --- | ---: | --- | --- | --- |
| 60% compact | 61 | [Source](model/ansi.blend) | [GLB](assets/ansi.glb) | [Preview](model/preview.png) |
| 80% tenkeyless | 87 | [Source](model/tkl.blend) | [GLB](assets/tkl.glb) | [Preview](model/tkl.png) |
| 100% full size | 104 | [Source](model/full.blend) | [GLB](assets/full.glb) | [Preview](model/full.png) |

The larger boards use [extended.py](model/extended.py) to add function and navigation clusters and the optional numpad. Append `tkl` or `full` after `-- final` in the rebuild command below. Some function keys and system shortcuts may be intercepted by the OS or browser. All on-screen keys are clickable.

Open [ansi.blend](model/ansi.blend) in Blender 5.3.1. Each cap is named for its event code and carries custom properties `code` and `label`. Legends and homing bars move with the cap. The browser loads [ansi.glb](assets/ansi.glb) with the local Three.js r187 GLTFLoader. The Fn key is clickable even on keyboards that handle it internally.

To regenerate the model, edit [layout.json](model/layout.json) or [build.py](model/build.py) and run `blender -b --factory-startup -P model/build.py -- final` from the project directory. This replaces the blend, GLB, and preview, so save manual edits separately. The export uses metres and Y-up coordinates. The desk, camera, and studio lighting belong to the preview scene.

## Saved preferences

Layout, sound profile, volume, RGB mode and colour, key trail position, typing hands, analog travel and per-key indicators are remembered in this browser using local storage. Clearing site data resets them. If storage is unavailable, settings still work for the current tab. Key history, travel readings and device identifiers are never saved by the app.

## Typing options

**Typing hands** starts on. Use the gear menu to turn it off. The stylized hands follow clicks and physical keys. When two held keys share a finger, the most recently pressed one gets priority. The keys themselves remain independently playable.

**RGB glow** supports a random hue per press or a fixed colour from the picker. Switch off RGB to disable the effect.

[Compare the sound profiles](model/profiles.wav) in order of Thocky, Clacky, Clicky and Creamy. Each second plays four regular keys and a spacebar. The player uses the existing switch recordings with onset trimming, separate press and release levels, EQ, subtle stereo positioning and pitch variation. Larger keys use lower playback rates.

The optional cartoon hands load from `assets/hands.glb` on first use. Run `blender -b --factory-startup -P model/hands.py` to rebuild the smooth hand mesh. The browser mirrors it, adds the cuffs and animates each digit using the exported root and tip positions.

## Experimental Wooting travel

Use Chrome or Edge on HTTPS or localhost. In settings choose **Wooting → Connect keyboard**, select the keyboard, then enable **Analog travel** and press a key. Both switches start off on first use. Previously authorized devices can be detected, but each session requires an explicit connection before applying your saved analog preference. Input is processed in memory while the page has focus. Disconnect stops reading.

**Travel indicator** starts off. Each pressed key displays its own slim, solid mint bar. The bar disappears on release. Percentages reflect the device's normalized reading, not calibrated millimetres. Partial travel moves each key independently. Sound, RGB and history follow normal actuation events. Clicks and standard keyboards retain digital travel.

The decoder targets Wooting v1 and v2 analog reports using the [AnalogSense protocol reference](https://analogsense.org/JavaScript-SDK/AnalogSense.js). Browser tests used simulated reports. Physical hardware and other Hall effect brands remain unverified.

## Mobile typing

On touch devices the tester requests the native keyboard on load. If the browser requires a gesture, tap **Tap to type** or the desk. **Done** dismisses the keyboard. The scene and trail follow the visible viewport as the keyboard opens and closes.

Mobile input tracks changes as the keyboard composes a word, mapping letters, digits and punctuation to the displayed ANSI keys. The app clears the field after each completed edit or when focus leaves it. Native keyboards may combine characters or omit modifier events, so these animations represent text input rather than measured switch travel.
