import type { ToolResult } from "@/components/tool-shell/types";

export type StackFrame = { className: string; method: string; location: string };
export type Throwable = {
  relation: "top" | "cause" | "suppressed";
  type: string;
  message: string;
  frames: StackFrame[];
  omitted: number;
};
export type StackTraceOptions = { appPackage: string };

const HEADER =
  /^\s*(?:(Caused by|Suppressed):\s*|Exception in thread "[^"]*"\s+)?((?:[a-zA-Z_$][\w$]*\.)+[A-Z][\w$]*)(?::\s?(.*))?$/;
const FRAME = /^\s*at\s+(?:[^\s()/]+\/{1,2})?([\w$.<>-]+)\.([\w$<>-]+)\(([^)]*)\)\s*$/;
const OMITTED = /^\s*\.\.\.\s*(\d+)\s+(?:more|common frames omitted)/;

/** Packages treated as libraries when no application package is given. */
const LIBRARY_PREFIXES = [
  "java.", "javax.", "jakarta.", "jdk.", "sun.", "com.sun.", "org.springframework.", "org.apache.", "org.hibernate.",
  "com.zaxxer.", "io.netty.", "reactor.", "org.junit.", "org.mockito.", "com.fasterxml.", "org.postgresql.", "com.mysql.",
  "oracle.jdbc.", "io.micrometer.", "org.aspectj.", "net.bytebuddy.", "kotlin.", "kotlinx.", "io.undertow.", "org.eclipse.",
  "feign.", "io.grpc.", "com.google.", "okhttp3.", "org.slf4j.", "ch.qos.", "org.thymeleaf.", "io.opentelemetry.",
  "org.testng.", "org.gradle.", "org.h2.", "com.mongodb.", "io.lettuce.", "redis.clients.", "software.amazon.", "com.amazonaws.",
];

const simpleName = (type: string) => type.split(".").pop() ?? type;
const frameText = (f: StackFrame) => `${f.className}.${f.method}(${f.location})`;

export function parseStackTrace(input: string): Throwable[] {
  const throwables: Throwable[] = [];
  let current: Throwable | null = null;

  for (const line of input.split(/\r?\n/)) {
    const frame = FRAME.exec(line);
    if (frame) {
      current?.frames.push({ className: frame[1], method: frame[2], location: frame[3] });
      continue;
    }
    const omitted = OMITTED.exec(line);
    if (omitted) {
      if (current) current.omitted += Number(omitted[1]);
      continue;
    }
    const header = HEADER.exec(line);
    if (header && (header[1] || /(Exception|Error|Throwable|Failure|Fault)$/.test(simpleName(header[2])))) {
      current = {
        relation: header[1] === "Caused by" ? "cause" : header[1] === "Suppressed" ? "suppressed" : "top",
        type: header[2],
        message: (header[3] ?? "").trim(),
        frames: [],
        omitted: 0,
      };
      throwables.push(current);
      continue;
    }
    // Multi-line exception messages continue until the first frame.
    if (current && current.frames.length === 0 && line.trim()) {
      current.message = `${current.message}\n${line.trim()}`.trim();
    }
  }
  return throwables;
}

export function isApplicationFrame(frame: StackFrame, appPackage: string): boolean {
  if (/\$\$|\$Proxy|^jdk\.proxy/.test(frame.className)) return false; // generated proxies
  const prefix = appPackage.trim();
  if (prefix) return frame.className.startsWith(prefix.endsWith(".") ? prefix : `${prefix}.`) || frame.className === prefix;
  return !LIBRARY_PREFIXES.some((p) => frame.className.startsWith(p));
}

/** Short, practical guidance for the most common root causes. */
export function hintFor(t: Throwable): string | null {
  const name = simpleName(t.type);
  const msg = t.message;

  if (name === "NullPointerException") {
    const helpful = /Cannot (?:invoke|read|load|store|assign)[^"]*"([^"]+)"[^"]*because "([^"]+)" is null/.exec(msg);
    if (helpful) return `"${helpful[2]}" was null when the code tried to use ${helpful[1]}. Check where it is assigned, or guard it with Objects.requireNonNull / Optional.`;
    return "A value was null where an object was required. Run on Java 14+ to get helpful messages that name the null variable.";
  }
  if (name === "NumberFormatException") {
    const value = /For input string: "([^"]*)"/.exec(msg)?.[1];
    return value !== undefined
      ? `The text "${value}" could not be parsed as a number. Validate or trim input before Integer.parseInt / Long.parseLong.`
      : "Text could not be parsed as a number. Validate input before parsing.";
  }
  if (name === "LazyInitializationException") {
    return "A lazy JPA association was accessed after the Hibernate session closed. Fetch it in the query (JOIN FETCH or an entity graph), map to a DTO inside the transaction, or keep the work within @Transactional.";
  }
  if (name === "BeanCurrentlyInCreationException") {
    return "Spring found a circular dependency between beans. Break the cycle by moving shared logic to a third bean, or inject with @Lazy as a last resort.";
  }
  if (name === "NoSuchBeanDefinitionException" || name === "NoUniqueBeanDefinitionException") {
    return "Spring could not find exactly one bean of the required type. Check component scanning (package location), @Profile and @Conditional settings, or mark one bean @Primary / use @Qualifier.";
  }
  if (name === "BeanCreationException" || name === "UnsatisfiedDependencyException") {
    return "A Spring bean failed to start. The deepest 'Caused by' (shown as the root cause) is the real problem.";
  }
  if (["ConnectException", "CannotGetJdbcConnectionException", "UnknownHostException", "NoRouteToHostException"].includes(name) || /Connection refused/i.test(msg)) {
    return "The service could not reach another system. Check that it is running, and that the host, port and credentials in your configuration (for example spring.datasource.url) are correct for this environment.";
  }
  if (name === "SocketTimeoutException" || name === "TimeoutException" || /timed out/i.test(msg)) {
    return "A remote call took too long. Check the downstream service's health and set explicit connect and read timeouts, with retries only for idempotent calls.";
  }
  if (["DataIntegrityViolationException", "ConstraintViolationException", "SQLIntegrityConstraintViolationException", "DuplicateKeyException"].includes(name) || /duplicate key|unique constraint/i.test(msg)) {
    return "The database rejected the write because it violates a constraint (unique key, foreign key or NOT NULL). The constraint name in the message tells you which.";
  }
  if (name === "HttpMessageNotReadableException") {
    return "The request body could not be read: the JSON is malformed or does not match the target type. Compare the payload with the DTO's field names and types.";
  }
  if (name === "MethodArgumentNotValidException") {
    return "Bean Validation rejected the request (@Valid). The message lists each failing field and constraint.";
  }
  if (name === "UnrecognizedPropertyException") {
    return "The JSON has a property the target class does not declare. Add the field, rename it with @JsonProperty, or ignore unknown properties with @JsonIgnoreProperties(ignoreUnknown = true).";
  }
  if (name === "ClassCastException") {
    return "An object was cast to a type it is not. Check generic collections filled with mixed types and casts after deserialization.";
  }
  if (name === "ConcurrentModificationException") {
    return "A collection was modified while being iterated. Use Iterator.remove(), removeIf(), or a concurrent collection.";
  }
  if (/IndexOutOfBoundsException$/.test(name)) {
    return "An index was outside the bounds of a list, array or string. Check loop limits and empty collections.";
  }
  if (name === "StackOverflowError") {
    const counts = new Map<string, number>();
    for (const f of t.frames) counts.set(frameText(f), (counts.get(frameText(f)) ?? 0) + 1);
    const [top] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    return top && top[1] > 1
      ? `Infinite or very deep recursion. ${top[0]} appears ${top[1]} times; check its exit condition. With JPA or Jackson, look for bidirectional relationships in toString, equals or serialization.`
      : "Infinite or very deep recursion. Check the exit condition of recursive methods and bidirectional relationships in toString or JSON serialization.";
  }
  if (name === "OutOfMemoryError") {
    return /Metaspace/.test(msg)
      ? "The JVM ran out of Metaspace, often from class-loader leaks or many generated proxies. Check -XX:MaxMetaspaceSize and redeploy patterns."
      : "The JVM ran out of memory. Capture a heap dump (-XX:+HeapDumpOnOutOfMemoryError) and look for large collections or caches; check -Xmx against container limits.";
  }
  return null;
}

export function analyzeStackTrace(input: string, { appPackage }: StackTraceOptions): ToolResult {
  const all = parseStackTrace(input);
  if (all.length === 0) {
    return {
      ok: false,
      error: "No Java exception was found. Paste the full stack trace, starting with the exception line (for example: java.lang.NullPointerException: ...).",
    };
  }

  // The main chain is the first top-level exception and its causes; suppressed ones are listed separately.
  const firstTop = all.findIndex((t) => t.relation !== "suppressed");
  const chain: Throwable[] = [];
  for (let i = Math.max(firstTop, 0); i < all.length; i++) {
    const t = all[i];
    if (t.relation === "suppressed") continue;
    if (t.relation === "top" && chain.length > 0) break;
    chain.push(t);
  }
  const suppressed = all.filter((t) => t.relation === "suppressed");
  const root = chain[chain.length - 1] ?? all[0];

  // Where to look: the first application frame, starting from the root cause and moving outward.
  let lookAt: StackFrame | undefined;
  for (let i = chain.length - 1; i >= 0 && !lookAt; i--) {
    lookAt = chain[i].frames.find((f) => isApplicationFrame(f, appPackage));
  }

  const frames = all.flatMap((t) => t.frames);
  const appFrames = frames.filter((f) => isApplicationFrame(f, appPackage));
  const firstLine = (m: string) => m.split("\n")[0];

  const lines = ["Root cause", `${root.type}${root.message ? `: ${firstLine(root.message)}` : ""}`];
  lines.push("", "Where to look", lookAt ? frameText(lookAt) : "No frame from your code was found. Set your application package to narrow it down.");

  if (chain.length > 1) {
    lines.push("", "Exception chain (outermost first)");
    chain.forEach((t, i) => {
      const suffix = i === chain.length - 1 ? "  ← root cause" : "";
      lines.push(`${i + 1}. ${simpleName(t.type)}${t.message ? `: ${firstLine(t.message)}` : ""}${suffix}`);
    });
  }

  const hint = hintFor(root) ?? chain.map(hintFor).find(Boolean) ?? null;
  if (hint) lines.push("", "Hint", hint);

  if (appFrames.length > 0) {
    lines.push("", "Frames in your code");
    const unique = [...new Set(appFrames.map(frameText))];
    lines.push(...unique.slice(0, 15));
    if (unique.length > 15) lines.push(`… and ${unique.length - 15} more`);
  }

  if (suppressed.length > 0) {
    lines.push("", "Suppressed exceptions");
    lines.push(...suppressed.map((t) => `${simpleName(t.type)}${t.message ? `: ${firstLine(t.message)}` : ""}`));
  }

  lines.push(
    "",
    `Frames: ${frames.length} shown, ${appFrames.length} in your code${all.some((t) => t.omitted) ? `, ${all.reduce((s, t) => s + t.omitted, 0)} omitted as duplicates` : ""}.`,
  );

  const where = lookAt ? ` First frame in your code: ${lookAt.className.split(".").pop()}.${lookAt.method}(${lookAt.location}).` : "";
  return { ok: true, output: lines.join("\n"), message: `Root cause: ${simpleName(root.type)}.${where}` };
}
