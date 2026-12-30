"use client";

import type { ComponentType } from "react";
import dynamic from "next/dynamic";

/**
 * Lazy-loaded tool implementations, keyed by registry ID. Each tool ships in its own chunk
 * and is still server-rendered, so tool pages have meaningful HTML.
 * Adding a tool = registry metadata + one entry here (+ its ID in implemented.ts).
 */
export const TOOL_IMPLEMENTATIONS: Readonly<Record<string, ComponentType>> = {
  "json-formatter": dynamic(() => import("./json/json-formatter-tool")),
  "json-validator": dynamic(() => import("./json/json-validator-tool")),
  "json-minifier": dynamic(() => import("./json/json-minifier-tool")),
  "json-to-csv": dynamic(() => import("./json/json-to-csv-tool")),
  "csv-to-json": dynamic(() => import("./json/csv-to-json-tool")),
  "yaml-json": dynamic(() => import("./json/yaml-json-tool")),
  "xml-formatter": dynamic(() => import("./text/xml-formatter-tool")),
  base64: dynamic(() => import("./encoding/base64-tool")),
  "url-encoder": dynamic(() => import("./encoding/url-tool")),
  "jwt-inspector": dynamic(() => import("./security/jwt-tool")),
  "hash-generator": dynamic(() => import("./security/hash-tool")),
  uuid: dynamic(() => import("./text/uuid-generator-tool")),
  "regex-tester": dynamic(() => import("./text/regex-tester-tool")),
  timestamp: dynamic(() => import("./date/timestamp-tool")),
  diff: dynamic(() => import("./text/text-diff-tool")),
  "java-formatter": dynamic(() => import("./java/java-formatter-tool")),
  "java-to-json": dynamic(() => import("./java/pojo-json-tool")),
  lombok: dynamic(() => import("./java/lombok-tool")),
  stacktrace: dynamic(() => import("./java/stacktrace-tool")),
  "spring-properties": dynamic(() => import("./spring/spring-config-tool")),
  cron: dynamic(() => import("./spring/cron-tool")),
  maven: dynamic(() => import("./java/maven-tool")),
  gradle: dynamic(() => import("./java/gradle-tool")),
  "http-status": dynamic(() => import("./api/http-status-tool")),
  "sql-formatter": dynamic(() => import("./sql/sql-formatter-tool")),
  "sql-insert": dynamic(() => import("./sql/sql-insert-tool")),
  "sql-explain": dynamic(() => import("./sql/sql-checklist-tool")),
  "curl-builder": dynamic(() => import("./api/curl-builder-tool")),
  "header-parser": dynamic(() => import("./api/header-analyzer-tool")),
  "openapi-viewer": dynamic(() => import("./api/openapi-viewer-tool")),
  "log-parser": dynamic(() => import("./microservices/log-parser-tool")),
  "correlation-id": dynamic(() => import("./microservices/correlation-id-tool")),
};
