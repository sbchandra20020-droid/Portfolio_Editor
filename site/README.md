# Portfolio: S Bhuvana Chandra

A static site with no frameworks. `index.html` is the interactive portfolio and `resume.html` is the plain resume page.

## Edit it
The easiest way is the visual editor. Open `editor.html` from the editor folder, click **Import**, choose `portfolio-data.json` from this folder, make your changes and export again.

You can also edit `content.js` by hand and then run `node build.js`. That regenerates `index.html` and `resume.html` with the same templates the editor uses.

## Publish on GitHub Pages
Copy everything in this folder into the root of your `portfolio2` repository and push.
The site goes live at the address set in `siteUrl` in `content.js`. Link previews on LinkedIn and WhatsApp use that address, so keep it correct.

## Files
- `content.js`: all the text, projects, skills and links.
- `render.js`: the page templates, shared with the editor. `build.js` runs them.
- `assets/js/bg.js`: the live circuit-board background.
- `assets/js/site.js`: navigation, the project pop-ups, the Ctrl/⌘ K search and the filters.
- `assets/css/`: the styles. `assets/img/`: your photo and the link-preview image.
- `portfolio-data.json`: your content and photo together, for re-importing into the editor.
