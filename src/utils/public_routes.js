const config = require('../config.js');

// ----- base app public routes -----
const basePublicRoutes = [
    `${config.services.base_root_api_prefix}/auth/login`,
    `${config.services.base_root_api_prefix}/auth/register`,
    `${config.services.base_root_api_prefix}/auth/activation`,
];

const paymentPublicRoutes = [
    `${config.services.payment_root_api_prefix}/hello`,
]

const notifyPublicRoutes = [
    `${config.services.notify_root_api_prefix}/hello`,
];

const isPublicRoute = (req) => {
    let path_prefix = req.path.split('/')[1]
    // console.log("req.path: ", req.path, "path_prefix: ", path_prefix)
    switch (path_prefix) {
        case 'base': return basePublicRoutes.includes(req.path);
        case 'notify': return notifyPublicRoutes.includes(req.path);
        case 'payment': return paymentPublicRoutes.includes(req.path);
        default: break;
    }
}

module.exports = { isPublicRoute }