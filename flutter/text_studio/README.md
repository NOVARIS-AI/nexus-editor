# NEXUS Text Studio — Flutter module

This is a standalone Flutter implementation of the Text Studio canvas prototype. It is kept separate from the React/TypeScript editor while the dedicated Text Library page is established.

## Run

```sh
cd flutter/text_studio
flutter pub get
flutter run
```

## Implemented in this starter module

- Editable text layers and layer selection
- Drag, pinch-scale and two-finger rotation using one scale gesture recognizer
- Live canvas preview with selectable gradient backgrounds
- Per-layer colour, size, bold, glow and drop-shadow controls
- Add, edit and remove text layers
- Simple motion preview toggle

The module is not yet wired to the React editor, project persistence, timeline keyframes, AI generation or video export. Those are later integration tasks; this README does not claim those features are already working.
