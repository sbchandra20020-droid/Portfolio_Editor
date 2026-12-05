# Portfolio Editor

Edit your whole portfolio in the browser and publish it with one click.
No installation and no coding.

- **Editor:** https://sbchandra20020-droid.github.io/Portfolio_Editor/
- **Live portfolio:** https://sbchandra20020-droid.github.io/Portfolio_V_F/ (repository `Portfolio_V_F`)

## Start
Open the editor link above in Chrome or Edge. You can also double-click **`editor.html`** in a downloaded copy.
The editor always starts from the version that is live on your website, so you can continue on any computer.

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
- **Your work saves automatically in this browser** until you publish it. The label next to it shows **Unpublished changes** or **Live**.
- **Reset:** throws away your changes and goes back to the version that is live now.

## Publish
Click **Publish**, then **Publish now**. The editor saves your changes into the `Portfolio_V_F` repository, and the live site updates about a minute later.

**One-time setup on each computer:** the editor needs a GitHub access token that is allowed to change your portfolio repository.
1. Open https://github.com/settings/personal-access-tokens/new while signed in as `sbchandra20020-droid`.
2. Give it a name (for example "Portfolio editor") and an expiry date.
3. Under **Repository access**, choose **Only select repositories** and pick **Portfolio_V_F**.
4. Under **Permissions → Repository permissions**, set **Contents** to **Read and write**.
5. Click **Generate token**, copy it, and paste it into the Publish dialog. Keep **Remember the token on this device** ticked so you only do this once.

The token can only change `Portfolio_V_F`. Don't share it. If it expires, create a new one the same way. **Forget token** removes it from the computer you're on.

To publish to a different repository, open **Repository settings** in the Publish dialog.

## Export (optional)
- **Export portfolio** downloads `portfolio-site-<date>.zip` containing the complete website, including `portfolio-data.json`.
- **Save to folder** (Chrome and Edge only) writes the same files straight into a folder you pick.
- **Import** loads a `portfolio-data.json` or `content.js` back into the editor.

## Folder contents
- `editor.html`: the editor. `index.html` just opens it, so the short link works.
- `lib/`: the editor's code. `publish.js` sends the site to GitHub, and `bundle.js` packs the site's styles and scripts.
- `site/`: the website template. `site/render.js` builds the pages for both the preview and the export, so exported sites look and behave exactly like the preview.
- `tools/make-bundle.js`: if you change anything in `site/assets`, `site/render.js`, `site/build.js` or `site/README.md`, run `node tools/make-bundle.js` so the editor picks it up.
