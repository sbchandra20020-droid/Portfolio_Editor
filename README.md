# Portfolio Editor

Edit your whole portfolio in the browser, then export a complete, ready-to-publish website.
No installation and no coding.

## Start
Double-click **`editor.html`** to open it in Chrome or Edge.

- **Left side:** forms for everything on the site (Profile, About, Experience, Projects, Skills, Education, Links & resume, Headings, Settings).
- **Right side:** the real portfolio, updating live as you type. Switch between **Portfolio** and **Resume page**, or **Desktop** and **Phone**.
- **✎ Edit:** point at any part of the preview and click this badge to jump to its form.

## What you can do
- **Photo:** Profile → Upload photo. It's cropped to a square automatically.
- **Add, remove or reorder** jobs, projects, skill groups, education, bullet points, links and quick facts: use **+ Add**, **↑ ↓** to move, **⧉** to duplicate and **✕** to remove.
- **Projects:**
  - **Main card:** the big card with numbers, "How I built it" and links.
  - **Small card:** a short card in the list under "More builds".
  - **Filter categories:** manage them at the top of the Projects tab.
- **Bold text:** wrap words in `**double stars**` in bullet points, About paragraphs, "What I built" and "Result".
- **Headings tab:** rename sections (the menu updates too), their small tags, and button texts.
- **Undo / Redo:** the ↶ ↷ buttons, or Ctrl+Z / Ctrl+Y.
- **Your work saves automatically in this browser.** To move to another computer, use Export and then Import.

## Export
- **Export portfolio** downloads `portfolio-site-<date>.zip`. Unzip it to get a `portfolio-site` folder containing the complete website:
  - the pages, your photo and the link-preview image
  - `portfolio-data.json`, for continuing to edit later
- **Save to folder** (Chrome and Edge only) writes the same files straight into a folder you pick.

To publish on GitHub Pages, copy everything inside `portfolio-site` into your `portfolio2` repository and push.

## Continue editing later
Click **Import** and choose the `portfolio-data.json` from an export. Your text and your photo come back.
You can also import a `content.js`.

## Folder contents
- `editor.html`: the editor.
- `lib/`: the editor's code, plus `bundle.js`, which packs the site's styles and scripts.
- `site/`: the website template. `site/render.js` builds the pages for both the preview and the export, so exported sites look and behave exactly like the preview.
- `tools/make-bundle.js`: if you change anything in `site/assets`, `site/render.js`, `site/build.js` or `site/README.md`, run `node tools/make-bundle.js` so the editor picks it up.
