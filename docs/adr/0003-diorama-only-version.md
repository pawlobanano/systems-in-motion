# The isometric 3D diorama is the only version

The course shows each system as one live isometric 3D model (three.js) that the reader steps through. The moving model is the core of the course: a reader sees the failure happen and does not have to imagine it from a text.

## Considered options

- Flat isometric drawings, or an immersive full-screen design: rejected. We compared each with the diorama and chose the diorama.
- Several versions side by side: rejected. Each feature must then be built more than once.

## Consequences

- WebGL is required. A browser with no WebGL gets a message in place of the scene, and the step text, the sources and the lesson menu still work. `blank()` in `web/gpu.js` stands in for the renderer, so the other modules need no second path. Phones need a lighter render (for example no shadows on PowerVR chips).
- `web/world.js` sets the shadow map once, when it creates the renderer. A change at run time can make a phone lose the WebGL context, and Chrome then blocks WebGL for the site. Simpler graphics stops the update of the map and keeps the map and its shaders (ADR 0034).
