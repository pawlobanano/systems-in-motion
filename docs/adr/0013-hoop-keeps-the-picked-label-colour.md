# The hoop keeps the colour of the picked label

The hoop has the colour of the ring of the picked label (`--pick`) in both themes. So the reader sees that the hoop and the picked label belong together. The renderer draws through the ACES film curve and, in the dark theme, a bloom. Both change a scene colour, so the hoop needs three rules to look like `--pick`. `--pick` is a pale grey in the dark theme and a dark grey in the light one, the same in every lesson, so it stands out on each ground and says no state ([ADR 0033](0033-each-colour-has-one-job.md)).

- Raw colour: `Hoop.setTheme()` gives the ring the raw colour of `--pick` (`raw()` in `web/film.js`): the inverse of the film curve at the exposure of the theme. ACES cannot draw a vivid colour exactly. For such a colour `raw()` steps down 1% at a time to the nearest darker shade with no channel under zero.
- Shield: `Bloom` (`web/bloom.js`) adds its glow only where no hoop drew. Under a hoop that fades, it adds the share of the glow that shows through (1 minus the opacity of the ring). Without the shield, the glow of a green state ring tinted the hoop at the servers.
- No light of its own: the raw colour of `--pick` stays under the limit of the bloom in the dark theme. The shield covers only the line of the hoop. A hoop over the limit throws its light on the marks beside it, and they lose their colour.

## Considered options

- A shield with no glow share: rejected. While the ring drew in or faded out, the shield took the whole glow from under it. A dark band showed for about 0.1 s at each tap.
- A ring drawn after the bloom: rejected. It covered the badges, and a ring outside the scene pass cannot blend with a sign that fades.

## Consequences

- We accept one cost. Sign pixels over the ring line get no glow (a faint stripe).
- The matrices in `web/film.js` are written as rows. They look transposed against three.js but are right. `* 0.6 / exposure` undoes the factor that three.js ACES applies to the exposure.
- The composer render target has a stencil buffer (`stencilBuffer: true` in `web/world.js`). The default target has none.
- `blendMaterial.stencilWrite` is true but writes nothing: three.js turns on the stencil test only through `stencilWrite`. After the extra draws, `stencilRef` goes back to 0 and the opacity to 1, because the next main blend uses the same material.
- `hoop.setTheme()` runs after `world.setTheme()`, because it reads the exposure of the theme from the renderer.
- `test/film.test.mjs` checks that the film curve draws each raw colour as its page colour or a darker shade of it, and that the hoop stays under the limit of the bloom.
