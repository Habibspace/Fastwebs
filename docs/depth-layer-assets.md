# Depth Layer demo photography

The Solvane residence is a fictional original, generated with OpenAI image generation for this demonstration. The supplied images were used only as a visual reference for layering; no reference pixels, names, logos, or text were used. There is no stock URL, represented architect or third-party photographic license. No external image requests are used.

- **Background:** `public/v3-assets/heroes/depth-layer-courtyard.webp`, 1536 × 1024.
- **Foreground:** `public/v3-assets/heroes/depth-layer-courtyard-cutout.webp`, 1536 × 1024 RGBA WebP. Hand-traced alpha matte from that same photograph. Source pixels are not translated, rescaled separately, or regenerated. A full-size transparent canvas preserves positioning; transparent pixels compress, and keeping the original canvas avoids JavaScript positioning code.
- **Responsive:** matched 480, 768 and 1280 px derivatives in `public/v3-assets-responsive/heroes`, plus the canonical pair at 1536 px. Both layers use the background focal point and the same CSS object position.
- **Custom assets:** export both images at the same pixel dimensions and origin. Remove the sky from the foreground but do not crop the resulting transparent canvas. The layout confirmation is cleared after either source is replaced. Unconfirmed, unsupported or failed pairs render without a foreground; the renderer also rejects incompatible image ratios. The confirmation is not an automatic silhouette/content alignment check.
- **Starter crop:** x=56%, y=50% for both canvases. The background is the only high-priority image. The foreground is decorative and transparent. The optional HTML wordmark arrival uses existing V3 CSS; the two image layers never animate independently.
