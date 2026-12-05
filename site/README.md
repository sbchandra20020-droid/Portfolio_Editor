# Portfolio: S Bhuvana Chandra

Live at **https://sbchandra20020-droid.github.io/Portfolio_V_F/**

A static site with no frameworks. `index.html` is the interactive portfolio and `resume.html` is the plain resume page.

## Edit it
Use the portfolio editor: https://sbchandra20020-droid.github.io/Portfolio_Editor/

It opens with the version that is live here. Make your changes and click **Publish**. The editor saves them into this repository, and GitHub Pages updates the live site about a minute later. You don't need to copy files or push anything yourself.

You can also edit `content.js` by hand and run `node build.js`. That regenerates `index.html` and `resume.html` with the same templates the editor uses. The editor won't see those changes, though, because it reads `portfolio-data.json`. Make your changes in the editor if you want them to stay.

## Files
- `content.js`: all the text, projects, skills and links.
- `render.js`: the page templates, shared with the editor. `build.js` runs them.
- `assets/js/bg.js`: the live circuit-board background.
- `assets/js/site.js`: navigation, the project pop-ups, the Ctrl/⌘ K search and the filters.
- `assets/css/`: the styles. `assets/img/`: your photo and the link-preview image.
- `portfolio-data.json`: your content and photo together. The editor reads it to continue from the live version.
- `.nojekyll`: tells GitHub Pages to publish the files exactly as they are.
