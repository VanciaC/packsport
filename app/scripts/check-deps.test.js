const { findStale } = require('./check-deps');

const lock = {
  packages: {
    '': { name: 'app' },
    'node_modules/react': { version: '19.2.0' },
    'node_modules/react-native-svg': { version: '15.16.0' },
    'node_modules/fsevents': { version: '2.3.3', optional: true },
  },
};

describe('findStale', () => {
  test('nothing to report when every package is installed at its version', () => {
    const installed = {
      packages: {
        'node_modules/react': { version: '19.2.0' },
        'node_modules/react-native-svg': { version: '15.16.0' },
      },
    };
    expect(findStale(lock, installed)).toEqual([]);
  });

  test('reports a package added by a pull', () => {
    const installed = { packages: { 'node_modules/react': { version: '19.2.0' } } };
    expect(findStale(lock, installed)).toEqual(['react-native-svg 15.16.0 (missing)']);
  });

  test('reports a package installed at another version', () => {
    const installed = {
      packages: {
        'node_modules/react': { version: '19.1.0' },
        'node_modules/react-native-svg': { version: '15.16.0' },
      },
    };
    expect(findStale(lock, installed)).toEqual(['react 19.2.0 (installed: 19.1.0)']);
  });

  test('ignores optional packages, never installed on another platform', () => {
    const installed = {
      packages: {
        'node_modules/react': { version: '19.2.0' },
        'node_modules/react-native-svg': { version: '15.16.0' },
      },
    };
    expect(findStale(lock, installed)).not.toContainEqual(expect.stringContaining('fsevents'));
  });
});
