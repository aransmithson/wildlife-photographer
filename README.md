# Wildframe — Woodland Wildlife Photography (Three.js)

A 3D wildlife photography game built on a procedural temperate woodland engine with dappled sunlight, babbling streams, silver birch groves, ancient ruins, passing rain showers, and a full day/night cycle.

## Features

- **13 Woodland Species Bound to Authentic Habitats & Active Times of Day**:
  - **Dawn & Golden Dusk**: *Woodland Stag*, *River Otter*, *Cottontail Rabbit*
  - **Dawn & Sunlit Day**: *Woodland Doe*, *Red Squirrel*, *Woodland Robin*, *River Kingfisher* (creek banks), *Grey Heron* (wading in streams)
  - **Dawn, Dusk & Night**: *Red Fox* (trails, birch groves & ruins)
  - **Golden Dusk & Moonlit Night**: *Tawny Owl* (ruin arches & hollow oak boughs), *European Badger* (deep oak & fallen logs), *Woodland Hedgehog* (fern beds — curls into a ball if rushed!)
  - **Rain / Damp Dusk & Night**: *Fire Salamander* (emerges on mossy creek banks during/after rain showers)
- **Full DSLR / Mirrorless Camera Optics**:
  - **Optical Zoom (`28mm` – `400mm`)** with realistic telephoto FOV and handheld breathing sway
  - **Aperture (`f/1.4` – `f/22`)** driving both exposure and real-time WebGL **Depth-of-Field Bokeh**
  - **Shutter Speed (`1/4000s` – `1/2s`)** driving exposure and motion/shake freeze
  - **ISO (`100` – `12800`)** with authentic high-ISO sensor grain
  - **Manual Focus Ring (`Q`/`E`) & Center Autofocus (`R`)** + live **Focus Peaking**, **DOF distance rail**, **Rule-of-Thirds Grid**, **Aperture Priority (`A`) vs Full Manual (`M`)**, **Silent Electronic Shutter**, **Night Flash**, and **Breath-Hold Brace (`Shift`)**
- **Stalking & Stealth AI**:
  - Stand, **Crouch (`C`)**, and **Prone Crawl (`Z`)**
  - Hide inside **fern clumps**, watch the **wind compass** to stalk downwind of scent-sensitive mammals, and toggle **Silent Shutter (`X`)** to avoid startling animals
- **Automated Photo Rating & Persistent Scrapbook**:
  - Every photo is graded (0–100 pts, 1–5★) across **Framing**, **Focus & DOF**, **Exposure**, **Sharpness**, and **Artistry & Pose** with actionable critic notes
  - Saved in **IndexedDB** with EXIF stamps, a **Species Field Guide**, lightbox view, and JPG downloads

## Run Locally

```bash
npm install
npm run dev
```
