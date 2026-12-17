import { redact, redactString } from "./redact.js";

/** The lowest level written. `silent` writes nothing. */
export type LogLevel = "debug" | "info" | "warn" | "error" | "silent";

/** One log line, after redaction. */
export interface LogEntry {
  level: Exclude<LogLevel, "silent">;
  time: string;
  message: string;
  context?: Record<string, unknown>;
}

/** Logger used across PaisaKit. */
export interface Logger {
  debug(message: string, context?: Record<string, unknown>): void;
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
}

/** Options for createLogger. */
export interface LoggerOptions {
  level?: LogLevel;
  /** Receives entries that are already redacted. Writes one JSON line per entry to stderr when not set. */
  sink?: (entry: LogEntry) => void;
}

const ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40, silent: 99 };

function defaultSink(entry: LogEntry): void {
  process.stderr.write(`${JSON.stringify(entry)}\n`);
}

/**
 * Creates a logger that hides keys, passwords, CNIC and mobile numbers before anything is written.
 * @param options - The level and an optional sink.
 * @returns The logger.
 */
export function createLogger(options: LoggerOptions = {}): Logger {
  const threshold = ORDER[options.level ?? "info"];
  const sink = options.sink ?? defaultSink;

  const write = (
    level: Exclude<LogLevel, "silent">,
    message: string,
    context?: Record<string, unknown>,
  ) => {
    if (ORDER[level] < threshold) return;
    const entry: LogEntry = {
      level,
      time: new Date().toISOString(),
      message: redactString(message),
    };
    if (context) entry.context = redact(context) as Record<string, unknown>;
    sink(entry);
  };

  return {
    debug: (m, c) => write("debug", m, c),
    info: (m, c) => write("info", m, c),
    warn: (m, c) => write("warn", m, c),
    error: (m, c) => write("error", m, c),
  };
}

export const noopLogger: Logger = {
  debug() {},
  info() {},
  warn() {},
  error() {},
};
