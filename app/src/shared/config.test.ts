import { API_URL, apiUrl } from './config';

describe('apiUrl', () => {
  test('puts a path the API gives behind the API address', () => {
    expect(apiUrl('/api/images/42')).toBe(`${API_URL}/api/images/42`);
  });

  test('keeps a full URL as it is', () => {
    expect(apiUrl('https://cdn.packsport.app/a.jpg')).toBe('https://cdn.packsport.app/a.jpg');
  });

  test('no photo stays no photo', () => {
    expect(apiUrl(null)).toBeNull();
    expect(apiUrl(undefined)).toBeNull();
    expect(apiUrl('')).toBeNull();
  });
});
