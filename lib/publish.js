/*
 * Publishes the exported site straight to a GitHub repository through the GitHub API, as one commit.
 * Only files that differ from what is already in the repository are uploaded; GitHub Pages then
 * rebuilds the live site by itself (about a minute). Also reads files back from the live repository,
 * so the editor can start from what is published.
 *
 * Works in the browser (window.SBCPublish) and in Node 18+ (require), which the tests use.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SBCPublish = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const API = 'https://api.github.com';
  const enc = new TextEncoder();
  const toBytes = v => (typeof v === 'string' ? enc.encode(v) : v instanceof Uint8Array ? v : new Uint8Array(v));

  function base64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }

  // the id git gives a file's contents; equal ids mean the file is already up to date
  async function blobSha(bytes) {
    const subtle = root.crypto && root.crypto.subtle;
    if (!subtle) return null;                                       // no hashing here: upload everything
    const head = enc.encode('blob ' + bytes.length + '\0');
    const all = new Uint8Array(head.length + bytes.length);
    all.set(head); all.set(bytes, head.length);
    const d = new Uint8Array(await subtle.digest('SHA-1', all));
    return Array.from(d, x => x.toString(16).padStart(2, '0')).join('');
  }

  // where GitHub Pages serves a repository
  function pagesUrl(owner, repo) {
    const o = String(owner || '').toLowerCase();
    return String(repo || '').toLowerCase() === o + '.github.io' ? `https://${o}.github.io/` : `https://${o}.github.io/${repo}/`;
  }

  function explain(status, data, o, path) {
    const msg = (data && data.message) || '';
    const repo = `${o.owner}/${o.repo}`;
    if (status === 401) return 'GitHub did not accept the access token. It may be mistyped or expired: create a new one.';
    if (status === 403 && /rate limit/i.test(msg)) return 'GitHub is limiting requests right now. Wait a few minutes and publish again.';
    if (status === 403) return `This token is not allowed to change ${repo}. Give it access to that repository with "Contents: Read and write".`;
    if (status === 404 && /\/git\/ref\//.test(path)) return `Branch "${o.branch}" was not found in ${repo}, or the token cannot see the repository.`;
    if (status === 404) return `Repository ${repo} was not found, or the token cannot see it.`;
    if (status === 409) return `Repository ${repo} is empty. Add a first file to it on GitHub, then publish again.`;
    return `GitHub answered with error ${status}${msg ? ': ' + msg : ''}.`;
  }

  function client(o) {
    const f = o.fetch || root.fetch.bind(root);
    const base = `${API}/repos/${encodeURIComponent(o.owner)}/${encodeURIComponent(o.repo)}`;
    return async function gh(method, path, body) {
      const headers = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + o.token, 'X-GitHub-Api-Version': '2022-11-28' };
      if (body) headers['Content-Type'] = 'application/json';
      let res;
      try { res = await f(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }); }
      catch (e) { throw new Error('Could not reach GitHub. Check your internet connection and try again.'); }
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch (e) { /* not JSON */ }
      if (!res.ok) { const err = new Error(explain(res.status, data, o, path)); err.status = res.status; err.path = path; throw err; }
      return data;
    };
  }

  /*
   * o: { owner, repo, branch, token, files: { path: string | Uint8Array }, message,
   *      managed: paths this tool owns (removed from the repo when missing from files),
   *      minor: paths whose change alone is not worth a new version (e.g. a timestamp file),
   *      onStep: progress callback, fetch: optional fetch implementation }
   * → { upToDate, uploaded, removed, commit, commitUrl }
   */
  async function publish(o) {
    o = Object.assign({ branch: 'main', managed: [], minor: [], onStep() {} }, o);
    if (!o.token) throw new Error('Add your GitHub access token first.');
    const gh = client(o);
    const paths = Object.keys(o.files);
    const local = {};
    for (const p of paths) { const bytes = toBytes(o.files[p]); local[p] = { bytes, sha: await blobSha(bytes) }; }

    for (let attempt = 1; ; attempt++) {
      o.onStep('Reading your live site…');
      const ref = await gh('GET', `/git/ref/heads/${encodeURIComponent(o.branch)}`);
      const headSha = ref.object.sha;
      const head = await gh('GET', `/git/commits/${headSha}`);
      const tree = await gh('GET', `/git/trees/${head.tree.sha}?recursive=1`);
      const remote = {};
      (tree.tree || []).forEach(t => { if (t.type === 'blob') remote[t.path] = t.sha; });

      const changed = paths.filter(p => !local[p].sha || remote[p] !== local[p].sha);
      const removed = o.managed.filter(p => !(p in o.files) && remote[p]);
      if (!removed.length && changed.every(p => o.minor.indexOf(p) >= 0)) {
        return { upToDate: true, uploaded: 0, removed: 0, commit: headSha, commitUrl: `https://github.com/${o.owner}/${o.repo}/commit/${headSha}` };
      }

      const entries = [];
      for (let i = 0; i < changed.length; i++) {
        const p = changed[i];
        o.onStep(`Uploading ${i + 1} of ${changed.length}: ${p}`);
        const blob = await gh('POST', '/git/blobs', { content: base64(local[p].bytes), encoding: 'base64' });
        entries.push({ path: p, mode: '100644', type: 'blob', sha: blob.sha });
      }
      removed.forEach(p => entries.push({ path: p, mode: '100644', type: 'blob', sha: null }));

      o.onStep('Saving the new version…');
      const newTree = await gh('POST', '/git/trees', { base_tree: head.tree.sha, tree: entries });
      const commit = await gh('POST', '/git/commits', { message: o.message || 'Update portfolio', tree: newTree.sha, parents: [headSha] });
      try {
        await gh('PATCH', `/git/refs/heads/${encodeURIComponent(o.branch)}`, { sha: commit.sha, force: false });
      } catch (e) {
        if (e.status === 422 && attempt < 3) continue;              // the branch moved meanwhile: redo on top of it
        throw e;
      }
      return { upToDate: false, uploaded: changed.length, removed: removed.length, commit: commit.sha, commitUrl: `https://github.com/${o.owner}/${o.repo}/commit/${commit.sha}` };
    }
  }

  /*
   * Reads one text file from the repository: fresh through the API when a token is given,
   * otherwise (or if the token is refused) from the public raw file, which GitHub may cache for a few minutes.
   * Resolves to null when the file or repository does not exist yet.
   */
  async function readFile(o, path) {
    const f = o.fetch || root.fetch.bind(root);
    const branch = o.branch || 'main';
    if (o.token) {
      try {
        const res = await f(`${API}/repos/${encodeURIComponent(o.owner)}/${encodeURIComponent(o.repo)}/contents/${path}?ref=${encodeURIComponent(branch)}`,
          { headers: { Accept: 'application/vnd.github.raw+json', Authorization: 'Bearer ' + o.token, 'X-GitHub-Api-Version': '2022-11-28' }, cache: 'no-store' });
        if (res.ok) return await res.text();
        if (res.status === 404) return null;
      } catch (e) { /* fall back to the public file */ }
    }
    const res = await f(`https://raw.githubusercontent.com/${encodeURIComponent(o.owner)}/${encodeURIComponent(o.repo)}/${encodeURIComponent(branch)}/${path}`, { cache: 'no-store' });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('GitHub answered with error ' + res.status);
    return res.text();
  }

  return { publish, readFile, pagesUrl, blobSha };
});
