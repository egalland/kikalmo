# Skin contact and headwear fitting

Premium hair previously used a fixed 200px canvas, with vertical offsets shared by all six head morphologies. Headwear aligned the bottom of its canvas to the forehead; this treated a beanie like a hat perched above the scalp.

`scalpWidth` measures the contiguous crown from the existing alpha-derived `tops` landmarks. Premium hair now registers its inner hairline to the upper forehead and scales to that crown. Braids keep their tips at the collar independently of the face width. The silver afro shares the chocolate afro's geometry.

`CosmeticArt.headFits` describes each item's opening: source-pixel band width, band contact height, and fitting depth. Beanies and Christmas caps sit lower around the crown; berets, brimmed hats and crowns use their own contact lines. Eye clearance is capped in native face coordinates. Premium face transforms continue to move the head, hair and hat together. Headphone layering and costume face apertures are unchanged.

After geometry changes, regenerate `lib/avatar-framing.json` with `node scripts/measure-avatar-framing.mjs` to preserve the shared visible silhouette size in all avatar placements.

`tests/headwear-contact.test.mjs` checks actual raster contact and eye clearance across six face shapes and three body poses, including seasonal hats and all premium hairstyles. The existing uniform sizing, headset layering, hood contour and accessory tests protect the related rendering behavior.
