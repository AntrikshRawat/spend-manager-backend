const { createLogger, format, transports } = require("winston");

const colorizer = format.colorize();
const isTTY = Boolean(process.stdout.isTTY);

function safeStringify(value) {
  const seen = new WeakSet();
  try {
    return JSON.stringify(value, (_key, val) => {
      if (typeof val === "bigint") {
        return val.toString();
      }
      if (val && typeof val === "object") {
        if (seen.has(val)) {
          return "[Circular]";
        }
        seen.add(val);
      }
      return val;
    });
  } catch {
    return "[Unserializable]";
  }
}

function serializeError(err, depth = 0) {
  if (err === undefined || err === null) {
    return null;
  }
  if (!(err instanceof Error)) {
    if (typeof err === "object") {
      return err;
    }
    return { message: String(err) };
  }

  const details = {
    name: err.name || "Error",
    message: err.message || "Unknown error",
  };

  if (err.code !== undefined) details.code = err.code;
  if (err.statusCode !== undefined) details.statusCode = err.statusCode;
  if (err.status !== undefined) details.status = err.status;
  if (err.body !== undefined) details.body = err.body;
  if (err.errors && typeof err.errors === "object" && depth < 3) {
    if (Array.isArray(err.errors)) {
      details.errors = err.errors.map((e) => serializeError(e, depth + 1));
    } else {
      details.errors = Object.fromEntries(
        Object.entries(err.errors).map(([key, val]) => [
          key,
          serializeError(val, depth + 1),
        ]),
      );
    }
  }
  if (err.response) {
    if (err.response.status !== undefined) {
      details.responseStatus = err.response.status;
    }
    if (err.response.data !== undefined) {
      details.responseData = err.response.data;
    }
  }
  if (err.cause !== undefined && depth < 3) {
    details.cause = serializeError(err.cause, depth + 1);
  }

  return details;
}

function extractRequestMeta(req) {
  if (!req || typeof req !== "object") {
    return null;
  }
  const meta = {};
  if (req.method) meta.method = req.method;
  if (req.originalUrl || req.url) meta.url = req.originalUrl || req.url;
  if (req.userId !== undefined) meta.userId = req.userId;
  return Object.keys(meta).length > 0 ? meta : null;
}

const formatLogDetails = format((info) => {
  const splat = info[Symbol.for("splat")];
  let rawError = info.error ?? info.err;

  if (!rawError && Array.isArray(splat)) {
    rawError = splat.find((item) => item instanceof Error);
  }

  if (info instanceof Error) {
    rawError = info;
  }

  if (info.req) {
    const reqMeta = extractRequestMeta(info.req);
    if (reqMeta) {
      info.request = reqMeta;
    }
    delete info.req;
  }

  if (rawError !== undefined) {
    const serialized = serializeError(rawError);
    if (serialized) {
      info.errorDetails = serialized;
    }
    if (rawError instanceof Error && rawError.stack) {
      info.errorStack = rawError.stack;
    }
    delete info.error;
    delete info.err;
  }

  return info;
});

const consoleFormat = format.combine(
  format.timestamp({ format: "YYYY-MM-DD HH:mm:ss.SSS" }),
  formatLogDetails(),
  format.printf((info) => {
    const rawLevel = String(info.level || "info").toUpperCase();
    const levelLabel = isTTY
      ? colorizer.colorize(info.level, `[${rawLevel}]`)
      : `[${rawLevel}]`;

    const {
      timestamp,
      level: _level,
      message,
      errorDetails,
      errorStack,
      stack,
      ...rest
    } = info;

    delete rest[Symbol.for("level")];
    delete rest[Symbol.for("message")];
    delete rest[Symbol.for("splat")];

    const lines = [`${timestamp} ${levelLabel} ${message}`];

    if (Object.keys(rest).length > 0) {
      lines.push(`  context: ${safeStringify(rest)}`);
    }

    if (errorDetails) {
      lines.push(`  error: ${safeStringify(errorDetails)}`);
    }

    const finalStack = errorStack || stack;
    if (finalStack) {
      const indentedStack = String(finalStack)
        .split("\n")
        .map((line) => `    ${line}`)
        .join("\n");
      lines.push(`  stack:\n${indentedStack}`);
    }

    return lines.join("\n");
  }),
);

const logger = createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: consoleFormat,
  transports: [new transports.Console()],
});

module.exports = logger;
