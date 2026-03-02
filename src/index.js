const hyperExpress = require('hyper-express')
const logger = require('./utils/logger.js');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const config = require('./config.js');
const { rateLimit } = require('./middleware/rateLimit.js');
const { cors } = require('./middleware/cors.js');
const { proxyRequest } = require('./proxy/proxy.js');
const { verifyJWT } = require('./middleware/auth.js');
const { requestId } = require('./middleware/requestId.js');


const app = new hyperExpress.Server();

app.use(requestId);
app.use(cors);
app.use(rateLimit);


const publicRoutes = [
    `${config.services.base_root_api_prefix}/auth/login`,
    `${config.services.base_root_api_prefix}/auth/register`,
    `${config.services.base_root_api_prefix}/auth/activation`,
    `${config.services.base_root_api_prefix}/hello`    
];

function isPublicRoute(req) {
    return publicRoutes.includes(req.path);
}


app.any(`${config.services.base_root_api_prefix}/*`,  async (req, res) => {
    req.log.info('Routing to baseAppSrv ---');
    if (!isPublicRoute(req)) {
        const blocked = await verifyJWT(req, res);
        if (blocked) return;
    }
    console.log('nconfig.services.base : ', config.services.base);
    await proxyRequest(req, res, config.services.base);
});

app.any(`${config.services.payment_root_api_prefix}/*`,  async (req, res) => {
    req.log.info('Routing to paymentAppSrv');
    await proxyRequest(req, res, config.services.payment);
});

// ⚡ SSE route (no buffering)  
app.any(`${config.services.notify_root_api_prefix}/*`,  async(req, res) => {
    req.log.info('Routing to notifyAppSrv');
   await  proxyRequest(req, res, config.services.notify);
});

app.listen(config.port).then(() => logger.info(`Gateway running on ${config.port}`)).catch(err => logger.error(err));