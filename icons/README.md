# Icons

Place your extension icons here:

- `icon16.png` - 16x16 pixels
- `icon48.png` - 48x48 pixels  
- `icon128.png` - 128x128 pixels

You can create these icons using any image editor. For a quick start, you can use online tools like:
- https://www.favicon-generator.org/
- https://realfavicongenerator.net/

Or create simple placeholder icons using ImageMagick:

```bash
# Create placeholder icons (requires ImageMagick)
convert -size 16x16 xc:#1976d2 -pointsize 10 -fill white -gravity center -annotate +0+0 "V" icon16.png
convert -size 48x48 xc:#1976d2 -pointsize 30 -fill white -gravity center -annotate +0+0 "V" icon48.png
convert -size 128x128 xc:#1976d2 -pointsize 80 -fill white -gravity center -annotate +0+0 "V" icon128.png
```

For now, you can use any PNG images of the appropriate sizes as placeholders.
