import { isIos, keyBytes, pushSupport, type PushEnvironment, offersPush } from './pushSupport';

const chrome: PushEnvironment = {
  os: 'web',
  dev: false,
  serviceWorker: true,
  pushManager: true,
  notification: true,
  ios: false,
  standalone: false,
  permission: 'default',
};

describe('pushSupport', () => {
  test('offers the switch in a browser that has Web Push', () => {
    expect(pushSupport(chrome)).toBe('ready');
    expect(pushSupport({ ...chrome, permission: 'granted' })).toBe('ready');
  });

  test('explains the browser settings once the permission was refused', () => {
    expect(pushSupport({ ...chrome, permission: 'denied' })).toBe('blocked');
  });

  test('asks an iPhone in a Safari tab to add the app to the home screen', () => {
    const safariTab = { ...chrome, ios: true, pushManager: false, notification: false };
    expect(pushSupport(safariTab)).toBe('install-first');
  });

  test('offers the switch on an iPhone once the app is on the home screen', () => {
    expect(pushSupport({ ...chrome, ios: true, standalone: true })).toBe('ready');
  });

  test('hides the section where Web Push does not exist', () => {
    expect(pushSupport({ ...chrome, pushManager: false })).toBe('hidden');
    expect(pushSupport({ ...chrome, serviceWorker: false })).toBe('hidden');
    expect(pushSupport({ ...chrome, notification: false })).toBe('hidden');
    // iOS before 16.4: installed, but still without PushManager.
    expect(pushSupport({ ...chrome, ios: true, standalone: true, pushManager: false })).toBe(
      'hidden',
    );
  });

  test('hides the section in the native builds and in development', () => {
    expect(pushSupport({ ...chrome, os: 'android' })).toBe('hidden');
    expect(pushSupport({ ...chrome, os: 'ios', ios: true })).toBe('hidden');
    expect(pushSupport({ ...chrome, dev: true })).toBe('hidden');
  });
});

describe('isIos', () => {
  test('knows an iPhone and an iPad that says it is a Mac', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 5)).toBe(true);
  });

  test('leaves out a real Mac and Android', () => {
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 0)).toBe(false);
    expect(isIos('Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/131.0', 5)).toBe(false);
  });
});

describe('keyBytes', () => {
  test('decodes base64url without padding', () => {
    // "-_8" is base64url for 0xfb 0xff; the standard alphabet would read "+/8".
    expect(Array.from(keyBytes('-_8'))).toEqual([0xfb, 0xff]);
    expect(Array.from(keyBytes('AQID'))).toEqual([1, 2, 3]);
  });

  test('gives the 65 bytes of a P-256 public key', () => {
    const key = 'B' + 'A'.repeat(86);
    const bytes = keyBytes(key);
    expect(bytes.length).toBe(65);
    expect(bytes[0]).toBe(4);
  });
});

describe('offersPush (#405)', () => {
  it('offers where the switch works, or the app can be installed first', () => {
    expect(offersPush('ready', false, true)).toBe(true);
    expect(offersPush('install-first', false, true)).toBe(true);
  });

  it('does not once on, after a refusal, or where nothing can be received or sent', () => {
    expect(offersPush('ready', true, true)).toBe(false);
    expect(offersPush('blocked', false, true)).toBe(false);
    expect(offersPush('hidden', false, true)).toBe(false);
    expect(offersPush('ready', false, false)).toBe(false);
  });
});
