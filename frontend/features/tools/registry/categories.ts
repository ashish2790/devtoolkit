import type { ToolCategory } from "./types";

/** Display order follows 02-design-system-and-ux.md §2. */
export const CATEGORIES: readonly ToolCategory[] = [
  { id: "json", name: "JSON", description: "Format, validate and convert JSON and related data formats." },
  { id: "api", name: "API", description: "Build, inspect and debug HTTP requests and specifications." },
  { id: "java", name: "Java", description: "Java code, stack traces and build snippets." },
  { id: "spring-boot", name: "Spring Boot", description: "Spring configuration and framework helpers." },
  { id: "sql", name: "SQL", description: "Format and generate SQL. Queries are never executed." },
  { id: "microservices", name: "Microservices", description: "Logs, tracing and service-to-service debugging." },
  { id: "encoding", name: "Encoding", description: "Encode and decode Base64, URLs and more." },
  { id: "text", name: "Text", description: "Compare, match and generate text and identifiers." },
  { id: "security", name: "Security", description: "Inspect tokens and generate hashes locally." },
  { id: "date-time", name: "Date/Time", description: "Convert timestamps and work with time zones." },
];
