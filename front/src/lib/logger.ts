// Log levels
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4,
}

// Log categories for better organization
export enum LogCategory {
  AUTH = 'AUTH',
  API = 'API',
  ROUTER = 'ROUTER',
  STORE = 'STORE',
  COMPONENT = 'COMPONENT',
  TOKEN = 'TOKEN',
  STORAGE = 'STORAGE',
  MIDDLEWARE = 'MIDDLEWARE',
  RENDER = 'RENDER',
  USER = 'USER',
  ADMIN = 'ADMIN',
  PAYMENT = 'PAYMENT',
}

// Logger configuration
interface LoggerConfig {
  level: LogLevel;
  enabledCategories: LogCategory[];
  enableColors: boolean;
  enableTimestamp: boolean;
  enableStackTrace: boolean;
}

// Default configuration
const defaultConfig: LoggerConfig = {
  level: LogLevel.DEBUG, // Show all logs in development
  enabledCategories: Object.values(LogCategory), // All categories enabled
  enableColors: true,
  enableTimestamp: true,
  enableStackTrace: false,
};

class Logger {
  private config: LoggerConfig;

  constructor(config?: Partial<LoggerConfig>) {
    this.config = { ...defaultConfig, ...config };
  }

  // Update configuration
  configure(config: Partial<LoggerConfig>) {
    this.config = { ...this.config, ...config };
  }

  // Color codes for different log levels
  private getColorCode(level: LogLevel): string {
    if (!this.config.enableColors) return '';

    switch (level) {
      case LogLevel.DEBUG: return '\x1b[36m'; // Cyan
      case LogLevel.INFO: return '\x1b[32m'; // Green
      case LogLevel.WARN: return '\x1b[33m'; // Yellow
      case LogLevel.ERROR: return '\x1b[31m'; // Red
      default: return '\x1b[0m'; // Reset
    }
  }

  private getResetCode(): string {
    return this.config.enableColors ? '\x1b[0m' : '';
  }

  // Category color codes
  private getCategoryColor(category: LogCategory): string {
    if (!this.config.enableColors) return '';

    switch (category) {
      case LogCategory.AUTH: return '\x1b[35m'; // Magenta
      case LogCategory.API: return '\x1b[34m'; // Blue
      case LogCategory.ROUTER: return '\x1b[36m'; // Cyan
      case LogCategory.STORE: return '\x1b[32m'; // Green
      case LogCategory.COMPONENT: return '\x1b[37m'; // White
      case LogCategory.TOKEN: return '\x1b[33m'; // Yellow
      case LogCategory.STORAGE: return '\x1b[31m'; // Red
      case LogCategory.MIDDLEWARE: return '\x1b[35m'; // Magenta
      case LogCategory.RENDER: return '\x1b[90m'; // Gray
      case LogCategory.USER: return '\x1b[32m'; // Green
      case LogCategory.ADMIN: return '\x1b[31m'; // Red
      case LogCategory.PAYMENT: return '\x1b[33m'; // Yellow
      default: return '\x1b[0m'; // Reset
    }
  }

  // Format log message
  private formatMessage(
    level: LogLevel,
    category: LogCategory,
    message: string,
    data?: unknown
  ): string {
    const parts: string[] = [];

    // Timestamp
    if (this.config.enableTimestamp) {
      const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
      parts.push(`[${timestamp}]`);
    }

    // Level
    const levelColor = this.getColorCode(level);
    const levelName = LogLevel[level].padEnd(5);
    parts.push(`${levelColor}${levelName}${this.getResetCode()}`);

    // Category
    const categoryColor = this.getCategoryColor(category);
    parts.push(`${categoryColor}[${category}]${this.getResetCode()}`);

    // Message
    parts.push(message);

    // Data
    if (data) {
      parts.push(JSON.stringify(data));
    }

    return parts.join(' ');
  }

  // Check if log should be output
  private shouldLog(level: LogLevel, category: LogCategory): boolean {
    return (
      level >= this.config.level &&
      this.config.enabledCategories.includes(category)
    );
  }

  // Core logging method
  private log(level: LogLevel, category: LogCategory, message: string, data?: unknown) {
    if (!this.shouldLog(level, category)) return;

    const formattedMessage = this.formatMessage(level, category, message, data);

    // Choose console method based on level
    const consoleMethod = level >= LogLevel.ERROR ? console.error :
                         level >= LogLevel.WARN ? console.warn :
                         console.log;

    if (data !== undefined) {
      consoleMethod(formattedMessage, data);
    } else {
      consoleMethod(formattedMessage);
    }

    // Stack trace for errors if enabled
    if (level >= LogLevel.ERROR && this.config.enableStackTrace) {
      console.trace();
    }
  }

  // Public logging methods
  debug(category: LogCategory, message: string, data?: unknown) {
    this.log(LogLevel.DEBUG, category, message, data);
  }

  info(category: LogCategory, message: string, data?: unknown) {
    this.log(LogLevel.INFO, category, message, data);
  }

  warn(category: LogCategory, message: string, data?: unknown) {
    this.log(LogLevel.WARN, category, message, data);
  }

  error(category: LogCategory, message: string, data?: unknown) {
    this.log(LogLevel.ERROR, category, message, data);
  }

  // Specialized logging methods for common scenarios
  authStateChange(message: string, data?: unknown) {
    this.info(LogCategory.AUTH, `🔐 STATE: ${message}`, data);
  }

  authAction(message: string, data?: unknown) {
    this.info(LogCategory.AUTH, `🎯 ACTION: ${message}`, data);
  }

  authError(message: string, error?: unknown) {
    this.error(LogCategory.AUTH, `❌ ERROR: ${message}`, error);
  }

  apiRequest(method: string, url: string, data?: unknown) {
    this.info(LogCategory.API, `📤 ${method.toUpperCase()} ${url}`, data);
  }

  apiResponse(method: string, url: string, status: number, data?: unknown) {
    const emoji = status >= 400 ? '❌' : status >= 300 ? '🔄' : '✅';
    this.info(LogCategory.API, `📥 ${emoji} ${method.toUpperCase()} ${url} (${status})`, data);
  }

  apiError(method: string, url: string, error: unknown) {
    this.error(LogCategory.API, `💥 ${method.toUpperCase()} ${url} FAILED`, error);
  }

  routerNavigation(from: string, to: string, reason?: string) {
    const reasonText = reason ? ` (${reason})` : '';
    this.info(LogCategory.ROUTER, `🧭 ${from} → ${to}${reasonText}`);
  }

  storeUpdate(storeName: string, property: string, oldValue: unknown, newValue: unknown) {
    this.debug(LogCategory.STORE, `📦 ${storeName}.${property} updated`, {
      from: oldValue,
      to: newValue
    });
  }

  componentMount(componentName: string, props?: unknown) {
    this.debug(LogCategory.COMPONENT, `🔄 ${componentName} MOUNTED`, props);
  }

  componentUnmount(componentName: string) {
    this.debug(LogCategory.COMPONENT, `💀 ${componentName} UNMOUNTED`);
  }

  componentRender(componentName: string, data?: unknown) {
    this.debug(LogCategory.RENDER, `🎨 ${componentName} RENDERED`, data);
  }

  tokenEvent(event: string, data?: unknown) {
    this.info(LogCategory.TOKEN, `🎫 ${event}`, data);
  }

  storageEvent(operation: 'GET' | 'SET' | 'REMOVE', key: string, value?: unknown) {
    this.debug(LogCategory.STORAGE, `💾 ${operation} ${key}`, value);
  }

  // Group logging (for related operations)
  startGroup(category: LogCategory, title: string) {
    if (this.shouldLog(LogLevel.DEBUG, category)) {
      console.group(this.formatMessage(LogLevel.DEBUG, category, title));
    }
  }

  endGroup() {
    console.groupEnd();
  }

  // Timing utilities
  time(label: string) {
    console.time(label);
  }

  timeEnd(label: string) {
    console.timeEnd(label);
  }

  // Table logging for structured data
  table(category: LogCategory, data: unknown) {
    if (this.shouldLog(LogLevel.INFO, category)) {
      console.table(data);
    }
  }
}

// Create singleton logger instance
export const logger = new Logger();

// Export types for use in components
export type { LoggerConfig };

// Utility function to create component-specific logger
export const createComponentLogger = (componentName: string) => ({
  mount: (props?: unknown) => logger.componentMount(componentName, props),
  unmount: () => logger.componentUnmount(componentName),
  render: (data?: unknown) => logger.componentRender(componentName, data),
  debug: (message: string, data?: unknown) =>
    logger.debug(LogCategory.COMPONENT, `${componentName}: ${message}`, data),
  info: (message: string, data?: unknown) =>
    logger.info(LogCategory.COMPONENT, `${componentName}: ${message}`, data),
  warn: (message: string, data?: unknown) =>
    logger.warn(LogCategory.COMPONENT, `${componentName}: ${message}`, data),
  error: (message: string, data?: unknown) =>
    logger.error(LogCategory.COMPONENT, `${componentName}: ${message}`, data),
});

// Development-only logging helpers
export const devLog = {
  // Quick debug helpers that only work in development
  auth: (message: string, data?: unknown) => {
    if (process.env.NODE_ENV === 'development') {
      logger.debug(LogCategory.AUTH, message, data);
    }
  },
  api: (message: string, data?: unknown) => {
    if (process.env.NODE_ENV === 'development') {
      logger.debug(LogCategory.API, message, data);
    }
  },
  store: (message: string, data?: unknown) => {
    if (process.env.NODE_ENV === 'development') {
      logger.debug(LogCategory.STORE, message, data);
    }
  },
  component: (message: string, data?: unknown) => {
    if (process.env.NODE_ENV === 'development') {
      logger.debug(LogCategory.COMPONENT, message, data);
    }
  },
};

// Global logger configuration for development
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
  // Make logger available globally for debugging
  (window as unknown as { logger: Logger }).logger = logger;

  // Log environment info
  logger.info(LogCategory.AUTH, '🚀 Logger initialized in development mode');
  logger.info(LogCategory.AUTH, `📍 Frontend URL: ${window.location.origin}`);
  logger.info(LogCategory.AUTH, `🔗 API Base URL: ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003'}`);
}
