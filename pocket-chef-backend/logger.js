// logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info', // Log levels: error, warn, info, debug
  format: winston.format.json(), // Output logs in JSON format
  transports: [
    // Write all logs to `logs/combined.log`
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

// If we're not in production, also log to the console
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;