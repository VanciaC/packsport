const path = require('node:path');

const { resolveFile, cacheControl } = require('./serve-web');

const root = path.resolve('/srv/dist');
const files = new Set(
  ['index.html', 'sw.js', '_expo/static/js/web/entry-abc.js'].map((file) => path.join(root, file)),
);
const exists = (file) => files.has(file);

describe('resolveFile', () => {
  test('a file of the build is sent as it is', () => {
    expect(resolveFile(root, '/sw.js', exists)).toBe(path.join(root, 'sw.js'));
    expect(resolveFile(root, '/_expo/static/js/web/entry-abc.js', exists)).toBe(
      path.join(root, '_expo/static/js/web/entry-abc.js'),
    );
  });

  test('a page path gets the single index.html', () => {
    expect(resolveFile(root, '/', exists)).toBe(path.join(root, 'index.html'));
    expect(resolveFile(root, '/profile', exists)).toBe(path.join(root, 'index.html'));
    expect(resolveFile(root, '/card-look', exists)).toBe(path.join(root, 'index.html'));
  });

  test('a missing file with an extension stays a 404, never HTML', () => {
    expect(resolveFile(root, '/_expo/static/js/web/entry-old.js', exists)).toBeNull();
  });

  test('a path cannot leave the build', () => {
    expect(resolveFile(root, '/../secret.txt', exists)).toBeNull();
    expect(resolveFile(root, '/%2e%2e/secret.txt', exists)).toBeNull();
    expect(resolveFile(root, '/%E0%A4%A', exists)).toBeNull();
  });
});

describe('cacheControl', () => {
  test('hashed scripts are kept, the page and the service worker always checked', () => {
    expect(cacheControl('/_expo/static/js/web/entry-abc.js')).toContain('immutable');
    expect(cacheControl('/sw.js')).toBe('no-cache');
    expect(cacheControl('/profile')).toBe('no-cache');
  });
});
