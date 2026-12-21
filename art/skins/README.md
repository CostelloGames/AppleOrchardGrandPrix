# Apple Orchard Grand Prix — Rally truck skins and terrain textures

## Truck liveries

These assets use the **detailed four-view rally truck** template supplied by the game developer. Each full color, height and glow PNG is 1536 × 1024. Keep the existing UV/sprite mapping, with the same panel locations and orientation:

- SIDE: top of image; front faces right. The side image is used on both sides.
- TOP: lower left; front faces right, driver side is at the top.
- REAR: lower middle.
- FRONT: lower right.

All paintwork is clipped to the template's light-gray body-panel mask. The template's headings and guide lines have been removed; the background stays white. Every pixel outside the validated paint mask is identical across all five color maps. The original dark glass, wheel arches, roll bar, bumpers, lights, spare tires, and trim remain in the same positions. The paint-mask and cleaned reference PNGs are included for future skins.

### Five selectable liveries

1. Rusty Farm Hauler: faded red, rust, dirt, hay and worn paint.
2. Apple Racing: green and red graphics, cream stripe and decorative apple artwork.
3. Hellfire: charcoal, red flames and orange cracks.
4. Island Surf: white, turquoise waves, coral hibiscus artwork.
5. Basic Red: new, solid red, no rust, no lettering, no stripes, no decals.

None of the liveries contains a racing number, words, sponsor text or real logos.

- Load the matching `- Color.png` as the color/albedo texture.
- Load the matching `- Height.png` as **linear grayscale data**, neutral height 128/255, darker = depressed, lighter = raised. Keep the effect subtle; no geometry is displaced merely because a paint color changes. The rust height map has fine surface variation, while clean painted liveries stay mostly flat except for panel seams.
- Only Hellfire has a `- Glow.png`. Use the black background as zero emissive intensity. The warm crack details are aligned to the painted artwork. Do not use the glow image as diffuse color.
- Reference images are for authoring, not extra skins.
- The Basic Red is a **skin for the same existing truck**, not a new vehicle mesh.

## Ground textures

Three initial textures from the supplied handoff: Grass, Dirt Road and Sand. All are 512 × 512 PNGs; each color map and its height map use the same procedural detail field and pixel alignment.

- Grass: green field grass with small clover patches.
- Dirt Road: compact brown dirt, scattered stones, faint longitudinal tire ruts.
- Sand: golden beach sand with subtle continuous ripples.

Use repeat wrap in both axes. Height is linear grayscale with 128 neutral. Color maps are sRGB. Prefer mipmaps for terrain, with an appropriate texture filter for the existing low-poly game visuals. Wraparound noise and periodic detail scatter were used to avoid hard seams. The dirt ruts run vertically in texture coordinates. The remaining seven requested terrain types are deferred until the first three are approved.

## Verification

All truck maps are 1536 × 1024; all ground maps are 512 × 512. Height images are true grayscale PNGs. All truck color changes are contained in the exact same paint mask. All pixels of the Hellfire emissive map outside that mask are zero. Ground edge pixel variation was checked against interior pixel variation for both the color and height maps.

The engine still needs to assign these textures to the existing truck and terrain materials. No changes were made to the game code.
