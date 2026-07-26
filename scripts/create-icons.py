#!/usr/bin/env python3
"""
Create required SEO icons from the main logo
"""
from PIL import Image
import os

def create_icon(input_path, output_path, size):
    """Create a square icon with padding to maintain aspect ratio"""
    try:
        # Open the original image
        img = Image.open(input_path)

        # Convert to RGBA if not already
        if img.mode != 'RGBA':
            img = img.convert('RGBA')

        # Calculate resize dimensions (maintain aspect ratio, fit within size)
        img.thumbnail((size, size), Image.Resampling.LANCZOS)

        # Create white background
        background = Image.new('RGBA', (size, size), (255, 255, 255, 255))

        # Calculate position to center the logo
        offset = ((size - img.size[0]) // 2, (size - img.size[1]) // 2)

        # Paste logo onto background
        background.paste(img, offset, img)

        # Convert to RGB (remove alpha) for better compatibility
        final = Image.new('RGB', (size, size), (255, 255, 255))
        final.paste(background, (0, 0))

        # Save
        final.save(output_path, 'PNG', optimize=True)
        print(f"✓ Created {os.path.basename(output_path)} ({size}x{size})")
        return True
    except Exception as e:
        print(f"✗ Failed to create {os.path.basename(output_path)}: {e}")
        return False

def main():
    base_dir = '/mnt/c/Study/ibd-frontend/public'
    input_path = os.path.join(base_dir, 'ibd-logo-main.png')

    if not os.path.exists(input_path):
        print(f"Error: Logo file not found at {input_path}")
        return

    print(f"Creating icons from: {input_path}")

    icons = [
        ('icon-192.png', 192),
        ('icon-512.png', 512),
        ('apple-touch-icon.png', 180),
    ]

    success_count = 0
    for filename, size in icons:
        output_path = os.path.join(base_dir, filename)
        if create_icon(input_path, output_path, size):
            success_count += 1

    print(f"\n✓ Successfully created {success_count}/{len(icons)} icons!")

if __name__ == '__main__':
    main()
