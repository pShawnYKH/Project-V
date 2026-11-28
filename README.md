# Project V (Velmohr Interactive 3D Atlas)

An interactive, Runeterra-style 3D WebGL world map and D&D session archive for the dark medieval setting of Velmohr. Built with Three.js and a custom Blender-to-Web elevation pipeline, Project V combines real-world meter precision with low-RAM browser performance.

## Current Features
* **3D Displaced Terrain & Blender Pipeline:** Renders continent-scale terrain (`1 mm = 421.05 m`) from orthographic Blender bakes using lossless 16-bit RG height encoding for sub-meter vertical precision without 8-bit stair-stepping.
* **Runeterra-Style Stratosphere Camera:** North-up perspective navigation that smoothly tilts from a top-down world overview down to a 65-degree horizon angle at a 20 km stratosphere ceiling, with frustum-aware elastic border resistance and spring bounce-back (zero void clipping).
* **Toggleable Terrain Relief:** Switch between `1x Realistic` scale and `2x Fantasy` exaggerated elevation visuals while keeping all coordinates and distance calculations locked to true `1.0x` meters.
* **Terrain-Aware & Naval Pathfinding:**
  * **Terrain A\*:** Least-cost pathfinding over live elevation data that weighs steep mountain climbs against valley detours with adjustable slope avoidance.
  * **Auto-Ship Routing:** Tapping open water automatically engages naval A\* pathfinding with strict land-blocking constraints so sea routes steer cleanly around coastlines and islands.
  * **Overshoot-Free Curves:** Monotone cubic Hermite smoothing for custom multi-point curves without bulging or loops, plus direct straight-line comparisons.
* **3D Elevation-Adjusted Travel Calculator:** Computes 2D crow-flies distance, 3D surface distance, total ascent/descent, seafloor depth, and estimated travel duration across customizable D&D paces.
* **Meter-Precise Coordinate Pin Archive:** Place, search, edit, and organize lore locations projected onto 3D terrain, with local persistence and JSON export/import.
* **Low-Memory Architecture:** Zero-idle rendering, strip-based heightmap extraction into compact `Uint16Array` buffers, and fast ray-heightfield intersection instead of heavy triangle raycasting.

## Roadmap
* **Dynamic Quadtree LOD Tile Pyramid:** Stream multi-resolution Blender tiles based on camera altitude (up to 64K effective detail at 20 km stratosphere zoom) with sparse land-only tile baking to keep browser memory low.
* **Full Seafloor Bathymetry:** Sculpted ocean trenches and underwater depth contours integrated into both visual shading and elevation readouts.
* **Full Vite + React Integration:** Port the standalone 3D engine and minimal floating glass UI into the main TypeScript/React application architecture.
