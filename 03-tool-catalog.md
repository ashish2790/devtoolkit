# 03 — Tool Catalog and Build Priorities

Build the first 30 tools, then expand to 50. Each tool must have a dedicated route, metadata, examples, tests and a shared tool shell.

## Phase 1 — General developer utilities (launch essentials)
| ID | Tool | Default execution |
|---|---|---|
| json-formatter | JSON Formatter / Beautifier | Browser |
| json-validator | JSON Validator | Browser |
| json-minifier | JSON Minifier | Browser |
| json-to-csv | JSON to CSV | Browser |
| csv-to-json | CSV to JSON | Browser |
| xml-formatter | XML Formatter | Browser |
| yaml-json | YAML to JSON / JSON to YAML | Browser |
| base64 | Base64 Encode / Decode | Browser |
| url-encoder | URL Encode / Decode | Browser |
| jwt-inspector | JWT Decoder / Inspector (decode only) | Browser |
| uuid | UUID Generator | Browser |
| hash-generator | Hash Generator | Browser |
| regex-tester | Regex Tester | Browser |
| timestamp | Unix Timestamp Converter | Browser |
| diff | Text Diff / Compare | Browser |

## Phase 2 — Java and Spring ecosystem
| ID | Tool | Default execution |
|---|---|---|
| java-formatter | Java Code Formatter | Browser/library |
| java-to-json | Java POJO to JSON example generator | Browser |
| lombok | Lombok Annotation Reference / Generator | Browser |
| spring-properties | Spring Properties/YAML Converter | Browser |
| cron | Cron Expression Builder | Browser |
| stacktrace | Java Stack Trace Analyzer | Browser |
| maven | Maven Dependency Snippet Builder | Browser |
| gradle | Gradle Dependency Snippet Builder | Browser |
| http-status | HTTP Status Code Explorer | Browser |

## Phase 3 — SQL and microservices
| ID | Tool | Default execution |
|---|---|---|
| sql-formatter | SQL Formatter | Browser |
| sql-insert | JSON/CSV to SQL INSERT Generator | Browser |
| sql-explain | SQL Query Explanation Checklist | Browser |
| curl-builder | cURL Command Builder | Browser |
| header-parser | HTTP Header Analyzer | Browser |
| openapi-viewer | OpenAPI/Swagger Viewer | Browser |
| log-parser | Structured Log Parser | Browser |
| correlation-id | Correlation ID Generator | Browser |

## Phase 4 — Premium / advanced (expand to 50)
| ID | Tool | Execution |
|---|---|---|
| api-workbench | API Request Workbench | Server-controlled |
| json-compare-pro | Advanced JSON Compare with paths | Browser or premium server |
| api-collections | Saved API Collections | Backend |
| api-environments | Environment Profiles | Backend, secrets protected |
| api-run-history | API Run History | Backend, opt-in |
| schema-diff | JSON Schema Diff | Browser |
| jwt-signature-verify | JWT Signature Verification | Backend or local with user-provided key; never platform secret |
| webhook-inspector | Webhook Inspection Endpoint | Backend, premium |
| mock-api | Mock API Endpoints | Backend |
| team-workspace | Shared Tool Configurations | Backend |

## Requirements per tool
- Unique slug, title, description, keywords, category, access tier, execution mode.
- Valid input/output examples.
- Unit tests for valid, invalid, edge and large input.
- Copy/download support where relevant.
- Clear privacy and processing disclosure.
- No arbitrary server-side code execution.
- No secrets in URLs, analytics, logs or browser persistence.

## Tool selection policy
Do not add a tool solely to inflate the count. Prioritize search demand, developer frequency, differentiation and implementation safety. Confirm third-party library licenses before bundling.
