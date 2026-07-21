# Icon and Image Assets for SEO

## Required Files

The following image files need to be created and placed in the `/public` directory:

### 1. PWA Icons (Required by manifest.ts)

#### icon-192.png
- **Size:** 192x192 pixels
- **Format:** PNG with transparency
- **Purpose:** Android home screen icon (maskable)
- **Design:** 
  - Use brand logo centered
  - Safe zone: 140x140 pixels (avoid content outside this area)
  - Background: White or brand navy (#2d3473)
  - Logo should be recognizable at small size

#### icon-512.png
- **Size:** 512x512 pixels
- **Format:** PNG with transparency
- **Purpose:** Android splash screen, high-res devices
- **Design:**
  - Use brand logo centered
  - Safe zone: 384x384 pixels
  - Same design as 192px version, just higher resolution

### 2. Apple Touch Icon

#### apple-touch-icon.png
- **Size:** 180x180 pixels
- **Format:** PNG
- **Purpose:** iOS home screen icon
- **Design:**
  - iOS automatically applies rounded corners
  - Use square design with no pre-applied rounding
  - Background should be opaque (not transparent)

### 3. Favicon Variants (Optional but Recommended)

#### favicon.ico
- **Current Status:** Already exists in `/app/favicon.ico`
- **Recommendation:** Verify it contains 16x16 and 32x32 multi-resolution
- **Design:** Simple, recognizable logo mark

#### favicon-16x16.png
- **Size:** 16x16 pixels
- **Purpose:** Browser tab icon (PNG alternative)

#### favicon-32x32.png
- **Size:** 32x32 pixels
- **Purpose:** Browser tab icon (PNG alternative)

### 4. Open Graph Image

#### opengraph-image.tsx (✅ Created)
- **Status:** Dynamic OG image generator implemented
- **Size:** 1200x630 pixels
- **Purpose:** Social media sharing (Facebook, LinkedIn, Twitter)
- **Features:**
  - Dynamic generation using Next.js ImageResponse
  - Brand colors and styling
  - Auto-generated for all pages

**Alternative:** If you prefer a static image, create `app/opengraph-image.png` (1200x630) and delete `opengraph-image.tsx`.

## How to Create These Files

### Option 1: Use Cloudinary MCP (Recommended)

You have Cloudinary MCP available. You can:

1. Use an existing brand logo asset from Cloudinary
2. Transform/resize it to the required dimensions
3. Use Cloudinary transformations to:
   - Add padding for safe zones
   - Apply background colors
   - Generate multiple sizes from one source

Example workflow with Cloudinary:
```bash
# Upload your source logo first, then transform:
# For 192x192 maskable icon:
https://res.cloudinary.com/YOUR_CLOUD/image/upload/w_192,h_192,c_pad,b_rgb:2d3473/your-logo.png

# For 512x512 maskable icon:
https://res.cloudinary.com/YOUR_CLOUD/image/upload/w_512,h_512,c_pad,b_rgb:2d3473/your-logo.png
```

### Option 2: Design Tool (Figma, Canva, Photoshop)

1. Create a new canvas with exact dimensions
2. Import IBD logo
3. Apply brand colors:
   - Navy: #2d3473
   - Cream: #f8f6f3
4. Ensure logo is centered within safe zone
5. Export as PNG

### Option 3: Icon Generator Services

Use online PWA icon generators:
- https://www.pwabuilder.com/imageGenerator
- https://realfavicongenerator.net/
- https://favicon.io/

Upload one high-res logo and generate all sizes automatically.

## File Placement

All files should be placed in:
```
/mnt/c/Study/ibd-frontend/public/
├── icon-192.png
├── icon-512.png
├── apple-touch-icon.png
├── favicon-16x16.png (optional)
└── favicon-32x32.png (optional)
```

The `app/favicon.ico` stays in the app directory (Next.js convention).

## Design Guidelines

### Brand Colors
- **Primary (Navy):** #2d3473
- **Secondary (Cream):** #f8f6f3
- **Dark:** #1a1f4d
- **Accent:** Use sparingly for highlights

### Logo Requirements
- Must be legible at 16x16 (favicon)
- Must work on both light and dark backgrounds
- Should represent the "IBD" brand clearly
- Consider using lettermark "IBD" for small sizes

### Maskable Icons (192px, 512px)
Android may crop your icon into different shapes (circle, squircle, rounded square).

**Safe Zone Rules:**
- 192px icon: Keep important content within central 140x140px
- 512px icon: Keep important content within central 384x384px
- The outer area may be cropped on some devices

### Testing
After creating icons, test them:
1. **Favicon:** Open site in browser, check tab icon
2. **PWA Icons:** Use Chrome DevTools > Application > Manifest
3. **OG Image:** Use https://www.opengraph.xyz/ or share on Twitter/Slack
4. **Apple Icon:** Add to home screen on iOS device

## Current Status

✅ **Completed:**
- Dynamic OG image generator (opengraph-image.tsx)
- Manifest configuration pointing to these files
- Metadata setup for all images

⚠️ **Pending:**
- Create icon-192.png
- Create icon-512.png
- Create apple-touch-icon.png
- Verify favicon.ico is multi-resolution

## Next Steps

1. **Immediate:** Create the 3 required icon files (192, 512, apple-touch)
2. **Verify:** Test all icons in browser and PWA tester
3. **Optional:** Create additional favicon variants for better browser support
4. **Deploy:** Push changes and verify on production

## References

- [Web.dev - Add a web app manifest](https://web.dev/add-manifest/)
- [MDN - Maskable Icons](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Define_app_icons)
- [Next.js Metadata Files](https://nextjs.org/docs/app/api-reference/file-conventions/metadata)
