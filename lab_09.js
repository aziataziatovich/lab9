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