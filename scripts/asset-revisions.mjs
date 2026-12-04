import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export async function revisionedPath(root, url) {
  const bytes = await readFile(path.join(root, url));
  const digest = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  const extension = path.posix.extname(url);
  return url.slice(0, -extension.length) + '.' + digest + extension;
}

export async function writeAssetRevisions(root) {
  const sources = ['/assets/css/style.min.css', '/assets/js/site.js', '/assets/js/sticky-cta.js'];
  const replacements = [];
  for (const url of sources) {
    const revision = await revisionedPath(root, url);
    await writeFile(path.join(root, revision), await readFile(path.join(root, url)));
    const extension = path.posix.extname(url);
    const stem = url.slice(0, -extension.length).replaceAll('.', '\\.');
    const pattern = new RegExp('((?:href|src)=")' + stem + '(?:\\.[0-9a-f]{12})?\\' + extension + '(?:\\?[^"]*)?"', 'g');
    replacements.push([pattern, '$1' + revision + '"']);
  }

  async function updateHtml(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!['.git', 'node_modules', 'assets', 'scripts'].includes(entry.name)) await updateHtml(file);
      } else if (entry.isFile() && entry.name.endsWith('.html')) {
        const html = await readFile(file, 'utf8');
        let updated = html;
        for (const [pattern, value] of replacements) updated = updated.replace(pattern, value);
        if (updated !== html) await writeFile(file, updated);
      }
    }
  }
  await updateHtml(root);
}
