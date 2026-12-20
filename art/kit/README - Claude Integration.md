# Apple Orchard Grand Prix — Modular Character Creator

## Install

Extract this kit into the game assets. Load `manifest.json`. The source artwork is in `sprites/`, plus interface and intro artwork in `intro/`. All sprite grids use transparent RGBA PNG pixels, not a chroma key. Each cell is exactly 64 × 64, at 1×. There are no gutters, labels, or visible grid lines on production assets. The two Assembly Preview images are examples only; they are not atlases to slice.

## Data model

Store a custom driver as IDs, not as a flattened bitmap:

- Head shape and skin tone
- Eye, eyebrow and mouth styles
- Hair style (one shared ID for the rear and front sheets), hair tint
- Facial hair style and tint, headwear, eyewear
- Shirt/jacket style, trouser style and shoe style
- Keep expression, viewing angle, steering direction and full-body pose as runtime state

Create a default profile, allow independent choices, and save/load the IDs and tint colors. The player may change an outfit without regenerating head or facial frames. The head persists through racing, ejection, victory and podium presentation.

## Cell lookup and alignment

All `rows` and `columns` are ordered arrays of IDs, and indices are zero-based. For front and front-right faces, columns use `view/expression` or `view/skin_tone`. Use the exact literal IDs in the manifest. The front-right view may be mirrored for the opposite quarter view, including world-relative gaze as appropriate. Do not stretch or recenter individual parts.

```js
function cell(ctx, images, manifest, key, rowId, colId, x=0, y=0) {
  const sheet = manifest.sheets[key];
  const row = sheet.rows.indexOf(rowId);
  const col = sheet.columns.indexOf(colId);
  if (row < 0 || col < 0) throw new Error("Invalid sprite ID: " + key);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(images[key], col*64, row*64, 64, 64, x, y, 64, 64);
}
```

Build a 64×64 head image on a cleared offscreen canvas in order: rear hair, head, eyes, brows, mouth, facial hair, front hair, headwear, eyewear. For eyes, brows and mouth, use the same `view/expression` column in all three independent sheets. Tint the gray hair, facial hair, and brow layers independently; for hair, use the same tint on front and back. To tint a grayscale layer, multiply only its RGB by a tint color and preserve alpha. If you implement helmet-specific hair hiding, mask hair behind the helmet where needed; don't bake hair into headwear.

For cab rendering, use `manifest.cab_layer_order`. Select the same garment row and view/steer column in `cab_torso` and `cab_sleeves`. Match the skin tone between the head and hands. The steering wheel is independent; the arms and hands overlay it. The cab layers share the earlier Deluxe head-and-shoulders crop rather than the separate Section 9 lap-only crop.

## Full-body poses

Read `full_body_layer_order`. Draw each independent layer using the **same pose column**, choosing its own row for skin tone, shirt, trousers and shoes. The skin is a headless, neutral mannequin base; garments must be composited over it. Clothing sprites are intentionally separate from the skin and each other.

Build the same driver's head stack in an offscreen 64×64 canvas. Each pose specifies its source view, suggested expression, neck transform, scale and rotation in `full_pose_transforms`. Composite the head using this transform rather than recentering the image:

```js
function attachHead(ctx, headCanvas, tr) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(...tr.destination_pivot);
  ctx.rotate(tr.rotation_degrees * Math.PI / 180);
  ctx.scale(tr.scale, tr.scale);
  ctx.translate(-tr.source_pivot[0], -tr.source_pivot[1]);
  ctx.drawImage(headCanvas, 0, 0);
  ctx.restore();
}
```

For an opposite-quarter variant, mirror the completed frame around its centre if desired. Use the completed head canvas as the source, not separately transformed facial components. Quantize the output to the 64×64 raster before the game's camera scales the sprite.

The first 20 full-body columns match the flying pose sequence. Windmill 1–4 is a four-frame animation cycle. The four searching poses intentionally use the same body geometry; select the suggested eye direction. The final four columns are trophy overhead, two wave poses, and a podium stance. Draw the trophy prop only in the trophy pose, where the independent prop already aligns with the hands.

## Race state examples

- Normally driving: `normal`; choose steering left/straight/right.
- Mirror: `mirror_right` or `mirror_left`.
- Concentrating: `squint` or `focus`.
- Near miss: `bracing`.
- Airborne: `scared_air`, or a pose-specific expression.
- Overtake: `smug` or `laughing`.
- Finish victory: `cheering`, then full-body trophy or wave.
- Podium: full-body podium stance, trophy on first-place winner only.

Do not replace the existing 21 Deluxe drivers with custom heads. This is additional creator art. Default characters remain unchanged; the existing teen girl remains a passenger.

## Intro and editor

- `intro/Title Card.png`: previously created game title artwork, standalone widescreen image.
- `intro/Track Tour.png`: two 64×64 conceptual postcards, Hidden Cove and Super Seven. These are not exact renders of the maps. Add the other tracks once the complete roster is known, preferably from real map backgrounds or screenshots.
- `intro/Editor Background.png`: standalone 384×216 pixel-art clubhouse/editor backdrop.
- `intro/Editor Icons.png`: 16 independent buttons. Read `names_by_row` in the manifest to map icon names to their row/column.

Use nearest-neighbor filtering for all low-resolution images. Title card is the exception: it is a full-size illustration, not a 64px atlas.

## Acceptance checks

1. Every part must retain the exact 64×64 tile origin and shared anchor.
2. Change skin tone: hands, face, and full-body skin should all update.
3. Change one feature while holding the rest fixed.
4. Cycle all facial states in front and front-right views; eyes, brows and mouth must stay aligned.
5. Rotate and mirror the driver; test both mirror check directions.
6. Check all three steering poses for each garment.
7. Eject the same custom driver; verify shirt, pants, shoes, skin, headwear and facial expression survive the transition.
8. Verify the windmill loop and the four ground-search expressions.
9. Test podium/victory and independent trophy layering.
10. Save and reload a custom profile without flattening the assets.
