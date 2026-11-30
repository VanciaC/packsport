import { serviceWorkerAction } from './serviceWorker';

describe('serviceWorkerAction', () => {
  test('registers in a production web build', () => {
    expect(serviceWorkerAction({ os: 'web', dev: false, supported: true })).toBe('register');
  });

  test('removes any worker in development', () => {
    expect(serviceWorkerAction({ os: 'web', dev: true, supported: true })).toBe('unregister');
  });

  test('does nothing where service workers do not exist', () => {
    expect(serviceWorkerAction({ os: 'web', dev: false, supported: false })).toBe('none');
    expect(serviceWorkerAction({ os: 'ios', dev: false, supported: false })).toBe('none');
    expect(serviceWorkerAction({ os: 'android', dev: false, supported: true })).toBe('none');
  });
});
