const sharp = require("next/dist/compiled/sharp");
const path = require("path");
const fs = require("fs");

async function createIcons() {
  const publicDir = path.join(process.cwd(), "public");
  const inputPath = path.join(publicDir, "ibd-logo-main.png");

  // Verify input exists
  if (!fs.existsSync(inputPath)) {
    console.error("Error: ibd-logo-main.png not found in public directory");
    process.exit(1);
  }

  console.log("Creating SEO icons from:", inputPath);

  const icons = [
    { name: "icon-192.png", size: 192, desc: "PWA Icon 192x192" },
    { name: "icon-512.png", size: 512, desc: "PWA Icon 512x512" },
    { name: "apple-touch-icon.png", size: 180, desc: "Apple Touch Icon 180x180" },
  ];

  for (const icon of icons) {
    const outputPath = path.join(publicDir, icon.name);

    try {
      await sharp(inputPath)
        .resize(icon.size, icon.size, {
          fit: "contain",
          background: { r: 255, g: 255, b: 255, alpha: 1 },
        })
        .png()
        .toFile(outputPath);

      const stats = fs.statSync(outputPath);
      console.log(
        `✓ Created ${icon.name} (${icon.size}x${icon.size}) - ${(stats.size / 1024).toFixed(1)}KB`,
      );
    } catch (error) {
      console.error(`✗ Failed to create ${icon.name}:`, error.message);
      process.exit(1);
    }
  }

  console.log("\n✅ All SEO icons created successfully!");
}

createIcons();
