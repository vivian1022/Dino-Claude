# Dino Land 🦕

A playful dinosaur park for little kids (made for a 3-year-old).

- **Add dinos**: tap a dinosaur at the bottom (or drag it into the park). An egg drops in and hatches.
- **Tap a dino**: it roars, honks or screeches and says its name. The Dino Book on the side explains what it is, what it does and what it eats.
- **Feed them**: leaves, meat or fish. Each dino only eats the right food (wrong food = "yuck!").
- **Lifecycle**: egg → baby → kid → grown-up. Well-fed grown-ups lay eggs. Hungry dinos get sad and grey, and if nobody feeds them they turn into a fossil. Tap the bones for a new egg.
- **Playground**: slide, swings, water slide + pool, trampoline and a big tree. Dinos play there on their own, or drag them there.
- **Explore**: tap the tree (leaves fall), the pool (a fish jumps), clouds (rain), the volcano (eruption), butterflies and the sun.
- **Parent buttons** (top right): hunger speed 🐢/🐇/⚡, music on/off, voice on/off.

No build step and no assets: plain HTML/CSS/JS. All art is SVG and all sounds and music are made with the Web Audio API.
Progress is saved in the browser (localStorage).

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy

It's a static site, so Vercel serves it as-is (Framework preset: **Other**, no build command, output directory: root).
