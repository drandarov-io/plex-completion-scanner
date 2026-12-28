const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { parseQuery, sanitizeStrings } = require('../src/presentation/middleware/validators');

test('query, body and route parameters are sanitized under Express 5', async () => {
    const app = express();
    app.set('query parser', parseQuery);
    app.use(express.json());
    app.all('/echo/:name', sanitizeStrings, (req, res) => res.json({ query: req.query, body: req.body, params: req.params }));
    const server = app.listen(0, '127.0.0.1');
    await require('node:events').once(server, 'listening');

    try {
        const url = `http://127.0.0.1:${server.address().port}/echo/%20x%3Cscript%3Ey%3C%2Fscript%3E%20`;
        const search = '?title=%20Foo%3Cscript%3Ealert(1)%3C%2Fscript%3E%20&tag=a&tag=%20b%20';
        const posted = await fetch(url + search, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notes: [' kept<script>x</script>'] })
        });
        assert.deepEqual(await posted.json(), {
            query: { title: 'Foo', tag: ['a', 'b'] },
            body: { notes: ['kept'] },
            params: { name: 'x' }
        });
        assert.deepEqual((await (await fetch(url)).json()).body, {});
    } finally {
        server.close();
    }
});
