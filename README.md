# New Year 3D Dream World

A responsive, interactive 3D New Year greeting experience built with Three.js.

## Features
- Five destinations: Moonlit Island, Memories Gallery, Neon Dance Floor, Ferris Wheel, and New Year Finale.
- Keyboard navigation (WASD / arrow keys), mouse drag look, scroll zoom, touch movement pad, and pinch zoom.
- Animated water, stars, lanterns, glowing paths, dance floor, rotating Ferris wheel, and finale fireworks.
- Upload a custom photo into the 3D memories gallery (processed locally in the browser).
- Fullscreen, help panel, reset view, and ambient tone toggle.
- Responsive desktop and mobile layouts.

## Run locally
Serve the repository root with any static HTTP server. For example:

```bash
python3 -m http.server 8080
```

Open http://localhost:8080/public/ in a modern browser. The app imports Three.js 0.160.0 from jsDelivr, so internet access is required for that dependency and Google Fonts.

## Controls
- Drag: look around
- WASD / arrow keys: move
- Mouse wheel / pinch: zoom
- On-screen pad: move on touch devices
- Destination dock: jump to a location
- Add your photo: choose an image for the gallery frame
