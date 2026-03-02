const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger.js');

 function requestId(request, response, next) {
    const startTime = Date.now();
  // 1️⃣ Vérifie si le client a déjà envoyé un ID
  let id = request.headers['x-request-id'] || uuidv4();
  // 3️⃣ On l’attache à la requête
  request.id = id;
  // 4️⃣ On l’ajoute dans la réponse
  response.header('x-request-id', id);

  // Logger enrichi par requête
  request.log = logger.child({ requestId: id });

  request.log.info({
    method: request.method,
    url: request.url,
    ip: request.ip
  }, 'Incoming request');

  response.on('finish', () => {
    const duration = Date.now() - startTime;

    request.log.info({
      status: response.statusCode,
      duration
    }, 'Request completed');
  });

  // 5️⃣ Continue la chaîne middleware
  next();
}


module.exports = { requestId };
