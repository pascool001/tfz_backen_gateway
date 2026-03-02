const { request } = require('undici');
const config = require('../config.js');

async function proxyRequest(req, res, target) {
    //   const { method, url, headers } = req;
    const { method, url, } = req;
    const body = await req.buffer();

    // 🔥 Construction headers propres
    const internalHeaders = {
        'content-type': req.headers["content-type"] ?? "application/octet-stream",
        'x-request-id': req.id,
        'x-internal-key': config.internal_key,
        "x-user-id": String(req.user?.userId ?? ""),
        "x-user-email": String(req.user?.email ?? ""),
    };
    // console.log('internalHeaders', internalHeaders);
    // 3. Forward to microservice
    let upstream;
    try {
        console.log('target + url : ', target + url);
        upstream = await request(target + url, {
            method,
            headers: internalHeaders,
            body: body.length > 0 ? body : undefined,
        });

    } catch (err) {
        console.error(`[proxy] Upstream request failed → ${target + url}:`, err.message);
        return res.status(502).json({ error: "Bad Gateway", detail: "Upstream service unreachable." });
    }

    res.status(upstream.statusCode);

    for (const [key, value] of Object.entries(upstream.headers)) {
        // Skip headers that HyperExpress manages itself to avoid conflicts
        if (["transfer-encoding", "connection"].includes(key)) continue;
        res.header(key, value);
    }

    const data = await upstream.body.text();
    res.send(data);
}

module.exports = { proxyRequest };