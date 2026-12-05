#!/usr/bin/env node
/*
 * Renders the static pages from content.js with the shared renderer (render.js).
 *   node build.js   →  index.html (portfolio) + resume.html (resume page)
 * The visual editor (../editor.html) uses the same render.js, so both always produce the same pages.
 */
const fs = require('fs');
const path = require('path');
const R = require('./render.js');
const P = require('./content.js');

fs.writeFileSync(path.join(__dirname, 'index.html'), R.renderIndex(P));
fs.writeFileSync(path.join(__dirname, 'resume.html'), R.renderResume(P));
console.log('wrote index.html, resume.html');
