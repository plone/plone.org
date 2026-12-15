const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createServer } = require('node:http');
const { createRequire } = require('node:module');
const { test } = require('node:test');

// Resolve the same HTTP client that Volto uses during server-side rendering.
const fromVolto = createRequire(require.resolve('@plone/volto/package.json'));
const request = fromVolto('superagent');

test('Volto can follow HTTP redirects on Node 24', async (t) => {
  const server = createServer((req, res) => {
    if (req.url === '/target') return res.end('ok');
    res.writeHead(Number(req.url.slice(1)), { Location: '/target' });
    res.end();
  });
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;

  for (const status of [301, 302, 303, 307, 308]) {
    const response = await request.get(`${origin}/${status}`).timeout(5000);
    assert.equal(response.status, 200);
    assert.equal(response.text, 'ok');
  }
});
