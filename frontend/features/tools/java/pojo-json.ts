import type { ToolResult } from "@/components/tool-shell/types";
import {
  annotationName,
  annotationStringValue,
  parseJavaTypes,
  parseTypeExpression,
  type JavaField,
  type JavaType,
  type ParsedType,
} from "./java-source";

export type NamingStrategy = "as-declared" | "snake_case" | "kebab-case";
export type PojoJsonOptions = { naming: NamingStrategy };

const MAX_DEPTH = 12;

const INTEGERS = new Set(["int", "long", "short", "byte", "Integer", "Long", "Short", "Byte", "BigInteger", "AtomicInteger", "AtomicLong"]);
const DECIMALS = new Set(["double", "float", "Double", "Float", "BigDecimal"]);
const STRINGS = new Set(["String", "CharSequence", "StringBuilder"]);
const COLLECTIONS = new Set(["List", "ArrayList", "LinkedList", "Set", "HashSet", "LinkedHashSet", "TreeSet", "SortedSet", "Collection", "Iterable", "Queue", "Deque", "ArrayDeque"]);
const MAPS = new Set(["Map", "HashMap", "LinkedHashMap", "TreeMap", "SortedMap", "ConcurrentHashMap", "EnumMap"]);

/** Values follow Jackson's defaults with JavaTimeModule (ISO strings for java.time types). */
const FIXED: Record<string, unknown> = {
  boolean: true,
  Boolean: true,
  char: "a",
  Character: "a",
  LocalDate: "2026-01-15",
  LocalDateTime: "2026-01-15T09:30:00",
  LocalTime: "09:30:00",
  Instant: "2026-01-15T09:30:00Z",
  OffsetDateTime: "2026-01-15T09:30:00Z",
  ZonedDateTime: "2026-01-15T09:30:00Z",
  Date: 1768469400000,
  Duration: "PT30M",
  Period: "P1D",
  YearMonth: "2026-01",
  UUID: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  URI: "https://example.com",
  URL: "https://example.com",
  Object: {},
  JsonNode: {},
};

export function applyNaming(name: string, naming: NamingStrategy): string {
  if (naming === "as-declared") return name;
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean);
  return words.join(naming === "snake_case" ? "_" : "-");
}

function sampleString(fieldName: string): string {
  if (/e-?mail/i.test(fieldName)) return "user@example.com";
  if (/(url|uri|website|link)$/i.test(fieldName)) return "https://example.com";
  if (/phone|mobile/i.test(fieldName)) return "+1-555-0100";
  return "string";
}

type Context = {
  types: Map<string, JavaType>;
  naming: NamingStrategy;
  unknown: Set<string>;
};

function sample(type: ParsedType, fieldName: string, ctx: Context, stack: string[]): unknown {
  if (type.array > 0) {
    if (type.name === "byte" && type.array === 1) return "AQID"; // Jackson writes byte[] as Base64
    return [sample({ ...type, array: type.array - 1 }, fieldName, ctx, stack)];
  }
  const { name, args } = type;
  if (STRINGS.has(name)) return sampleString(fieldName);
  if (INTEGERS.has(name)) return /(^id$|Id$)/.test(fieldName) ? 1 : 0;
  if (DECIMALS.has(name)) return 1.5;
  if (name in FIXED) return FIXED[name];
  if (COLLECTIONS.has(name)) return [sample(args[0] ?? { name: "Object", args: [], array: 0 }, fieldName, ctx, stack)];
  if (MAPS.has(name)) return { key: sample(args[1] ?? { name: "Object", args: [], array: 0 }, fieldName, ctx, stack) };
  if (name === "Optional" || name === "AtomicReference") {
    return sample(args[0] ?? { name: "Object", args: [], array: 0 }, fieldName, ctx, stack);
  }

  const declared = ctx.types.get(name);
  if (!declared) {
    ctx.unknown.add(name);
    return null;
  }
  if (declared.kind === "enum") return declared.enumConstants[0] ?? null;
  if (stack.includes(name) || stack.length >= MAX_DEPTH) return null; // cycles and very deep graphs
  return objectFor(declared, ctx, [...stack, name]);
}

function jsonFields(type: JavaType, ctx: Context, seen = new Set<string>()): JavaField[] {
  if (seen.has(type.name)) return [];
  seen.add(type.name);
  const parent = type.extendsName ? ctx.types.get(type.extendsName) : undefined;
  const inherited = parent && parent.kind === "class" ? jsonFields(parent, ctx, seen) : [];
  const own = type.fields.filter(
    (f) =>
      !f.modifiers.includes("static") &&
      !f.modifiers.includes("transient") &&
      !f.annotations.some((a) => annotationName(a) === "JsonIgnore"),
  );
  return [...inherited, ...own];
}

function objectFor(type: JavaType, ctx: Context, stack: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of jsonFields(type, ctx)) {
    const property = field.annotations.find((a) => annotationName(a) === "JsonProperty");
    const key = (property && annotationStringValue(property)) || applyNaming(field.name, ctx.naming);
    Object.defineProperty(out, key, {
      value: sample(parseTypeExpression(field.type), field.name, ctx, stack),
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return out;
}

export function pojoToJson(input: string, { naming }: PojoJsonOptions): ToolResult {
  const types = parseJavaTypes(input);
  const root = types.find((t) => t.kind === "class" || t.kind === "record");
  if (!root) {
    return {
      ok: false,
      error: "No Java class or record was found. Paste a class with fields, for example: public class Order { private String id; }",
    };
  }

  const ctx: Context = { types: new Map(types.map((t) => [t.name, t])), naming, unknown: new Set() };
  const value = objectFor(root, ctx, [root.name]);

  let message = `Generated an example for ${root.name}.`;
  if (Object.keys(value).length === 0) message += " It has no serializable fields.";
  if (ctx.unknown.size > 0) {
    message += ` Types not found in your input were set to null: ${[...ctx.unknown].join(", ")}. Paste them too to fill them in.`;
  }
  return { ok: true, output: JSON.stringify(value, null, 2), message };
}
