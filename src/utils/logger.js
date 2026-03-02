const pino = require('pino');

const logger = pino({
    level: 'info',
    transport: {
        target: 'pino-pretty',
        options: {
            colorize: true
        }
    }
});

module.exports = logger

/**
 * import pino from 'pino';
import pretty from 'pino-pretty';

const stream = pretty({ colorize: true });

export const logger = pino({ level: 'info' }, stream);
 */