import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * public/sw.js runs in the browser's worker, outside the app's bundle: these tests run it in a
 * fake worker scope and check what it does with a push (#381).
 */
const source = readFileSync(join(__dirname, '../../../public/sw.js'), 'utf8');
const ORIGIN = 'https://app.packsport.test';

type Listener = (event: unknown) => void;

function loadWorker() {
  const listeners: Record<string, Listener> = {};
  const showNotification = jest.fn().mockResolvedValue(undefined);
  const openWindow = jest.fn().mockResolvedValue(null);
  const windows: { url: string; focus: jest.Mock; navigate: jest.Mock }[] = [];
  const self = {
    location: { origin: ORIGIN },
    registration: { showNotification },
    clients: { matchAll: jest.fn(async () => windows), openWindow, claim: jest.fn() },
    addEventListener: (type: string, listener: Listener) => {
      listeners[type] = listener;
    },
  };
  new Function('self', 'caches', source)(self, {});

  const dispatch = async (type: string, event: object) => {
    let done: Promise<unknown> = Promise.resolve();
    listeners[type]({ ...event, waitUntil: (promise: Promise<unknown>) => (done = promise) });
    await done;
  };
  const push = (data: unknown) =>
    dispatch('push', {
      data:
        data === undefined
          ? null
          : {
              json: () => (typeof data === 'string' ? JSON.parse(data) : data),
            },
    });
  const click = (url: unknown) =>
    dispatch('notificationclick', { notification: { close: jest.fn(), data: { url } } });
  return { push, click, showNotification, openWindow, windows };
}

describe('service worker pushes', () => {
  test('shows the title and body of the push, with the app icon', async () => {
    const worker = loadWorker();
    await worker.push({ title: 'Nouvelle invitation', body: 'Farid t’invite', url: '/matches' });
    expect(worker.showNotification).toHaveBeenCalledWith('Nouvelle invitation', {
      body: 'Farid t’invite',
      icon: '/icons/icon-192.png',
      data: { url: '/matches' },
    });
  });

  test('replaces a shown push with the same tag', async () => {
    const worker = loadWorker();
    await worker.push({ title: 'x', body: 'y', url: '/matches', tag: 'challenges' });
    expect(worker.showNotification).toHaveBeenCalledWith(
      'x',
      expect.objectContaining({ tag: 'challenges', renotify: true }),
    );
  });

  test('still shows something for an empty or unreadable push', async () => {
    const worker = loadWorker();
    await worker.push(undefined);
    await worker.push('not json');
    expect(worker.showNotification).toHaveBeenNthCalledWith(1, 'PackSport', expect.anything());
    expect(worker.showNotification).toHaveBeenNthCalledWith(2, 'PackSport', expect.anything());
  });

  test('never opens another site', async () => {
    const worker = loadWorker();
    await worker.push({ title: 'x', body: 'y', url: 'https://evil.test/login' });
    expect(worker.showNotification).toHaveBeenCalledWith(
      'x',
      expect.objectContaining({ data: { url: '/' } }),
    );
    await worker.click('//evil.test/login');
    expect(worker.openWindow).toHaveBeenCalledWith('/');
  });

  test('a tap opens the app on the page of the push', async () => {
    const worker = loadWorker();
    await worker.click('/rate?match=42');
    expect(worker.openWindow).toHaveBeenCalledWith('/rate?match=42');
  });

  test('a tap brings an open window to the front on that page', async () => {
    const worker = loadWorker();
    const open = { url: `${ORIGIN}/`, focus: jest.fn(), navigate: jest.fn() };
    open.focus.mockResolvedValue(open);
    open.navigate.mockResolvedValue(open);
    worker.windows.push(open);
    await worker.click('/matches');
    expect(open.focus).toHaveBeenCalled();
    expect(open.navigate).toHaveBeenCalledWith('/matches');
    expect(worker.openWindow).not.toHaveBeenCalled();
  });
});
