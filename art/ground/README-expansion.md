# Apple Orchard Grand Prix — Ground texture expansion

This package continues the previous Grass, Dirt Road and Sand set. All 14 production PNGs are 512 x 512, top-down, seamless wraparound tiles. Each color and height pair is pixel-aligned.

| Terrain | Color map | Height map |
| --- | --- | --- |
| Gravel | 04 Gravel - Color.png | 04 Gravel - Height.png |
| Mud | 05 Mud - Color.png | 05 Mud - Height.png |
| Rock | 06 Rock - Color.png | 06 Rock - Height.png |
| Black Lava Rock | 07 Black Lava Rock - Color.png | 07 Black Lava Rock - Height.png |
| Snow | 08 Snow - Color.png | 08 Snow - Height.png |
| Heather | 09 Heather - Color.png | 09 Heather - Height.png |
| Wet Sand | 10 Wet Sand - Color.png | 10 Wet Sand - Height.png |

Use color maps in sRGB, height maps as linear grayscale data (8-bit, 128 neutral; darker depressions, brighter raised features). Repeat wrap U and V. No baked directional illumination, reflective highlights, or emissive glow. Mud and wet sand are darkened to look damp; apply weather-dependent specularity through the engine, not via the color maps. Terrain height is intended for subtle surface relief, not large-scale mesh displacement.

The asset generation uses periodic procedural noise and wraparound detail placement. All dimensions, grayscale modes and edge-neighbor variation have been verified. Preserve the previous three maps; these seven extend the existing set.
