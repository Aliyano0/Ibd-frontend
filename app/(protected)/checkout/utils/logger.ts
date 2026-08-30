/**
 * Environment-aware logger for checkout flow
 * - Development: Full logging with metadata
 * - Production: Only errors/warnings, sanitized data
 */

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogMetadata {
  [key: string]: any;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';

  private log(level: LogLevel, message: string, metadata?: LogMetadata) {
    if (!this.isDevelopment && level === 'debug') {
      return; // Skip debug logs in production
    }

    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;

    if (this.isDevelopment) {
      // Rich logging in development
      const consoleMethod = level === 'info' ? 'log' : level;
      console[consoleMethod](
        `${prefix} ${message}`,
        metadata || ''
      );
    } else if (level === 'error' || level === 'warn') {
      // Only errors and warnings in production
      console[level](prefix, message, this.sanitizeMetadata(metadata));
    }
  }

  private sanitizeMetadata(metadata?: LogMetadata): LogMetadata | undefined {
    if (!metadata) return undefined;

    // Remove sensitive fields
    const sanitized = { ...metadata };
    const sensitiveKeys = ['password', 'token', 'apiKey', 'creditCard', 'cvv', 'honeypot'];

    for (const key of sensitiveKeys) {
      if (key in sanitized) {
        sanitized[key] = '[REDACTED]';
      }
    }

    return sanitized;
  }

  info(message: string, metadata?: LogMetadata) {
    this.log('info', message, metadata);
  }

  warn(message: string, metadata?: LogMetadata) {
    this.log('warn', message, metadata);
  }

  error(message: string, metadata?: LogMetadata) {
    this.log('error', message, metadata);
  }

  debug(message: string, metadata?: LogMetadata) {
    this.log('debug', message, metadata);
  }
}

export const logger = new Logger();
