import { auth, setAccessTokenProvider } from './client';

type OnResponse = NonNullable<typeof auth.onResponse>;
const respond = (request: Request, response: Response) =>
  (auth.onResponse as OnResponse)({ request, response } as Parameters<OnResponse>[0]);

function sent(method: string, token = 'old') {
  return new Request('https://api.test/api/me', {
    method,
    headers: { Authorization: `Bearer ${token}` },
  });
}

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue(new Response('{}', { status: 200 }));
  global.fetch = fetchMock;
});

describe('a call the API refuses (401)', () => {
  it('reads again once with a renewed token', async () => {
    setAccessTokenProvider(
      async () => 'old',
      async () => 'new',
    );

    const response = await respond(sent('GET'), new Response(null, { status: 401 }));

    expect(response?.status).toBe(200);
    const retried = fetchMock.mock.calls[0][0] as Request;
    expect(retried.headers.get('Authorization')).toBe('Bearer new');
  });

  it('does not send a write again behind the player', async () => {
    setAccessTokenProvider(
      async () => 'old',
      async () => 'new',
    );

    const response = await respond(sent('POST'), new Response(null, { status: 401 }));

    expect(response?.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('gives up when the session is over', async () => {
    setAccessTokenProvider(
      async () => 'old',
      async () => null,
    );

    const response = await respond(sent('GET'), new Response(null, { status: 401 }));

    expect(response?.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('leaves every other answer alone', async () => {
    const renew = jest.fn();
    setAccessTokenProvider(async () => 'old', renew);

    const response = await respond(sent('GET'), new Response(null, { status: 500 }));

    expect(response?.status).toBe(500);
    expect(renew).not.toHaveBeenCalled();
  });
});
