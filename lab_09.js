const LOG_LEVELS = { DEBUG: 0, INFO: 1, ERROR: 2 };

class Logger {
  constructor(options = {}) {
    this.level = LOG_LEVELS[options.level] ?? LOG_LEVELS.INFO;
    this.transports = options.transports || [new ConsoleTransport()];
    this.formatter = options.formatter || new TextFormatter();
  }

  shouldLog(level) {
    return LOG_LEVELS[level] >= this.level;
  }

  log(level, message, meta = {}) {
    if (!this.shouldLog(level)) return;

    const entry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      ...meta
    };

    const formatted = this.formatter.format(entry);
    this.transports.forEach(t => t.write(formatted, entry));
  }

  debug(message, meta) { this.log("DEBUG", message, meta); }
  info(message, meta) { this.log("INFO", message, meta); }
  error(message, meta) { this.log("ERROR", message, meta); }
}

function withLogging(fn, options = {}) {
  const logger = options.logger || new Logger();
  const level = options.level || "INFO";
  const logErrors = options.logErrors ?? true;

  function logCall(args, result, duration, error) {
    if (error) {
      if (logErrors) {
        logger.error(`${fn.name} threw an error`, {
          args,
          error: error.message,
          duration
        });
      }
      return;
    }

    logger.log(level, `${fn.name} called`, { args, result, duration });
  }

  if (fn.constructor.name === "AsyncFunction") {
    return async function(...args) {
      const start = Date.now();
      try {
        const result = await fn(...args);
        logCall(args, result, Date.now() - start, null);
        return result;
      } catch (err) {
        logCall(args, null, Date.now() - start, err);
        throw err;
      }
    };
  }

  return function(...args) {
    const start = Date.now();
    try {
      const result = fn(...args);
      logCall(args, result, Date.now() - start, null);
      return result;
    } catch (err) {
      logCall(args, null, Date.now() - start, err);
      throw err;
    }
  };
}

class ConsoleTransport {
  write(formatted, entry) {
    if (entry.level === "ERROR") {
      console.error(formatted);
    } else {
      console.log(formatted);
    }
  }
}

class FileTransport {
  constructor(filename) {
    this.filename = filename;
    this.fs = require("fs");
  }

  write(formatted) {
    this.fs.appendFileSync(this.filename, formatted + "\n");
  }
}

class TextFormatter {
  format(entry) {
    return `[${entry.timestamp}] [${entry.level}] ${entry.message}`;
  }
}