import type { ToolContent } from "../types";

export const JAVA_API_SQL_CONTENT: Record<string, ToolContent> = {
  "java-formatter": {
    seoTitle: "Java Code Formatter (Prettier Java)",
    about: [
      "Format Java source code with consistent indentation, line wrapping and spacing. The formatter is Prettier's Java plugin, running in your browser, so pasted code never leaves your machine.",
      "Use it to tidy a snippet before sharing it in a code review, to clean up generated code, or to read a long method that was pasted without line breaks.",
    ],
    steps: [
      "Paste a Java class, interface, record or a whole file.",
      "Choose 4 or 2 spaces of indentation and a line width of 80, 100 or 120.",
      "Select Format. The first run downloads the formatter, which is about 1 MB.",
      "Copy or download the formatted code.",
    ],
    troubleshooting: [
      {
        problem: "The formatter reports a syntax error.",
        fix: "It needs code that compiles syntactically. A single statement without a surrounding class or method may be rejected, so wrap it in a class first.",
      },
      {
        problem: "The style differs from my IDE.",
        fix: "Prettier Java has its own fixed style and does not read IntelliJ or Eclipse settings. Use your IDE formatter if your team has agreed on a different style.",
      },
    ],
    privacy: "Your code is formatted by JavaScript and WebAssembly that run in the page. It is parsed, never compiled or executed.",
    faqs: [
      {
        question: "Which Java versions are supported?",
        answer: "Modern Java syntax, including records, sealed types, switch expressions and text blocks, is supported by the Prettier Java parser.",
      },
      {
        question: "Does it change what my code does?",
        answer: "No. It changes only whitespace and line breaks, and keeps comments.",
      },
    ],
  },

  "java-to-json": {
    seoTitle: "Java POJO to JSON Example Generator",
    about: [
      "Paste a Java class or record and get an example JSON payload with a sensible value for every field. Jackson annotations such as @JsonProperty and @JsonIgnore are respected, and nested types you include are filled in as objects.",
      "It saves time when you document an API, write a request for Postman or curl, or build a test fixture for a Spring controller.",
    ],
    steps: [
      "Paste the root class or record first, followed by any related types it uses.",
      "Choose how property names are written: as declared, snake_case or kebab-case.",
      "Select Generate.",
      "Copy the JSON into your request, test or documentation.",
    ],
    troubleshooting: [
      {
        problem: "A nested field shows an empty object.",
        fix: "The tool only knows types you paste. Add the class for that field below the root class and generate again.",
      },
      {
        problem: "A field name does not match what my API returns.",
        fix: "Check for a global Jackson naming strategy in your application. Match it with the Property names option, or add @JsonProperty to the field.",
      },
    ],
    privacy: "The Java source is read as text to find fields and annotations. It is never compiled or run.",
    faqs: [
      {
        question: "Are Lombok classes supported?",
        answer: "Yes. Fields are read directly, so a class with @Data or @Value works without getters.",
      },
      {
        question: "Are the generated values real data?",
        answer: "No. They are placeholders chosen from each field's type and name, meant as a starting point.",
      },
    ],
  },

  lombok: {
    seoTitle: "Lombok Annotation Generator for Java Classes",
    about: [
      "Paste a verbose Java class and get a Lombok version. Getters, setters, constructors, equals, hashCode and toString are replaced by annotations, and any other methods are kept.",
      "Choose @Data for a mutable DTO, @Value for an immutable one, plain @Getter and @Setter, or a JPA-safe entity style that avoids @Data on entities.",
    ],
    steps: [
      "Paste the Java class.",
      "Pick a style: @Data, @Value, @Getter + @Setter, or JPA entity.",
      "Tick @Builder, @NoArgsConstructor or @AllArgsConstructor if you need them.",
      "Select Generate and copy the Lombok class.",
    ],
    troubleshooting: [
      {
        problem: "My JPA entity has performance or stack overflow problems with @Data.",
        fix: "@Data generates equals, hashCode and toString over every field, including lazy relations. Use the JPA entity style, which avoids those methods.",
      },
      {
        problem: "A custom method disappeared.",
        fix: "Only methods that look like getters, setters, constructors, equals, hashCode or toString are removed. If a getter has custom logic, keep it by hand, because Lombok will not generate it.",
      },
    ],
    privacy: "The class is transformed as text in your browser. It is never compiled or executed.",
    faqs: [
      {
        question: "Do I need the Lombok dependency?",
        answer: "Yes. Add org.projectlombok:lombok as a compileOnly or provided dependency with annotation processing enabled.",
      },
      {
        question: "Should I use Lombok or Java records?",
        answer: "For simple immutable data carriers on Java 16 or later, a record often replaces @Value. Lombok still helps with builders, mutable classes and JPA entities.",
      },
    ],
  },

  stacktrace: {
    seoTitle: "Java Stack Trace Analyzer: Find the Root Cause",
    about: [
      "Paste a Java or Spring Boot stack trace to find the root cause, the deepest Caused by section, and the first frame in your own code. Common exceptions come with a short hint about what usually causes them.",
      "Long traces from Spring, Hibernate or a servlet container bury the useful lines under framework frames. The analyzer pulls out the lines worth reading first.",
    ],
    steps: [
      "Paste the whole trace, including every Caused by section.",
      "Optionally enter your base package, for example com.example, so the tool can find your code.",
      "Select Analyze.",
      "Start with the root cause and the first frame in your code.",
    ],
    troubleshooting: [
      {
        problem: "No frame in my code was found.",
        fix: "Enter your base package in Your package. Without it the tool guesses by skipping well-known framework packages.",
      },
      {
        problem: "The root cause looks unrelated.",
        fix: "Check that the trace is complete. Lines shown as ... 42 more are normal, but a trace cut off by a log viewer may lose the last Caused by section.",
      },
    ],
    privacy: "Logs often contain tokens, email addresses or customer data. The analysis runs in your browser, but remove sensitive values before sharing a trace with anyone.",
    faqs: [
      {
        question: "Why is the root cause at the bottom?",
        answer: "Java prints the outermost exception first. Each Caused by wraps a deeper one, so the last Caused by is usually where the problem started.",
      },
      {
        question: "Does it work with Kotlin or Scala traces?",
        answer: "Yes. They use the same JVM stack trace format, although hints focus on common Java and Spring exceptions.",
      },
    ],
  },

  "spring-properties": {
    seoTitle: "Spring Boot Properties to YAML Converter",
    about: [
      "Convert application.properties to application.yml, or YAML back to properties. Lists written as key[0], key[1] become YAML sequences, and values are quoted the way Spring Boot's YAML parser needs.",
      "Spring reads YAML with SnakeYAML, which follows YAML 1.1. In that version, unquoted on, off, yes and no turn into booleans, so the converter quotes them to keep their meaning.",
    ],
    steps: [
      "Choose .properties to YAML, or YAML to .properties.",
      "Paste your configuration.",
      "Select Convert.",
      "Use Swap to convert the result back and check the round trip.",
    ],
    troubleshooting: [
      {
        problem: "A value such as off or no changed meaning.",
        fix: "In YAML 1.1 those words are booleans unless they are quoted. Keep the quotes that the converter adds.",
      },
      {
        problem: "Non-ASCII characters appear as \\uXXXX.",
        fix: "That comes from the Escape non-ASCII option, which older tools that read properties files as ISO-8859-1 need. Untick it if your files are read as UTF-8.",
      },
      {
        problem: "My file has several profile sections.",
        fix: "Separate documents with #--- in a properties file, or --- in YAML, as Spring Boot 2.4 and later expect. Each document is converted in turn, so check spring.config.activate.on-profile in each section afterwards.",
      },
    ],
    faqs: [
      {
        question: "Are comments kept?",
        answer: "No. Comments are dropped during conversion, so copy any important ones across by hand.",
      },
      {
        question: "Does it resolve ${placeholders}?",
        answer: "No. Placeholders are copied as text, and Spring resolves them when the application starts.",
      },
    ],
  },

  cron: {
    seoTitle: "Cron Expression Builder for Spring and Unix",
    about: [
      "Type a cron expression and read what it means in plain English, with the next run times listed. Spring's six-field @Scheduled format is the default, and the five-field Unix crontab format is available.",
      "Spring's format starts with a seconds field, so 0 0 9 * * MON-FRI runs at 9:00 on weekdays. Copying a Unix expression into @Scheduled without adding the seconds field is a common mistake.",
    ],
    steps: [
      "Choose Spring @Scheduled or Unix crontab.",
      "Type an expression, or pick a common schedule from the examples.",
      "Choose whether next runs are shown in your time zone or in UTC.",
      "Select Explain and check the next run times.",
    ],
    troubleshooting: [
      {
        problem: "Spring says the expression must have six fields.",
        fix: "Spring needs a leading seconds field. Add 0 in front of a five-field Unix expression.",
      },
      {
        problem: "The job runs at the wrong hour in production.",
        fix: "Servers often run in UTC. Set zone on @Scheduled, for example zone = \"Europe/Berlin\", and preview the times in UTC here.",
      },
    ],
    faqs: [
      {
        question: "Which special characters are supported?",
        answer: "The Spring format supports L, W and # for last, weekday and nth weekday, plus macros such as @daily and @hourly.",
      },
      {
        question: "Is this the same as Quartz cron?",
        answer: "It is close. Quartz also has six or seven fields, but uses ? for day fields and has a few differences in day-of-week numbering.",
      },
    ],
  },

  maven: {
    seoTitle: "Maven Dependency Snippet Builder for pom.xml",
    about: [
      "Turn group:artifact:version coordinates, Spring Boot starter names or Gradle dependency lines into Maven <dependency> blocks. You can set a scope for every line, or import a BOM into <dependencyManagement>.",
      "It is useful when moving a project from Gradle to Maven, or when a library's README only shows the Gradle form.",
    ],
    steps: [
      "Paste one dependency per line, in any supported form.",
      "Choose a scope, or keep the one from the input.",
      "Tick Import as BOM if the coordinates are a bill of materials.",
      "Select Build and paste the snippet into your pom.xml.",
    ],
    troubleshooting: [
      {
        problem: "The version is missing from the output.",
        fix: "Versions are not looked up online. Add the version to the input, or leave it out when the Spring Boot parent or a BOM manages it.",
      },
      {
        problem: "A line could not be read.",
        fix: "Use group:artifact or group:artifact:version. A Spring Boot starter can be entered by name alone, for example spring-boot-starter-web.",
      },
    ],
    faqs: [
      {
        question: "When should I use provided scope?",
        answer: "Use provided for dependencies the runtime supplies, such as the servlet API in an external container or Lombok at compile time.",
      },
      {
        question: "Does the tool check that a dependency exists?",
        answer: "No. Nothing is looked up online, so confirm coordinates on Maven Central.",
      },
    ],
  },

  gradle: {
    seoTitle: "Gradle Dependency Builder: Kotlin and Groovy DSL",
    about: [
      "Turn Maven XML, coordinates or Spring Boot starter names into Gradle dependency lines for the Kotlin DSL (build.gradle.kts) or the Groovy DSL (build.gradle). Maven scopes are mapped to the matching configuration, and BOMs become platform() imports.",
      "It helps when you copy a dependency from a README that only shows Maven XML, or when you migrate a build from Maven to Gradle.",
    ],
    steps: [
      "Paste one dependency per line, or a block of Maven <dependency> XML.",
      "Choose Kotlin or Groovy DSL.",
      "Choose a configuration such as implementation or testImplementation, or keep the one from the input.",
      "Select Build and paste the lines into your dependencies block.",
    ],
    troubleshooting: [
      {
        problem: "The Kotlin DSL output does not compile.",
        fix: "Check that you chose Kotlin DSL for a build.gradle.kts file. Kotlin needs parentheses and double quotes, which Groovy does not.",
      },
      {
        problem: "Lombok does not work after migrating.",
        fix: "Annotation processors need both compileOnly and annotationProcessor in Gradle. Add Lombok under both configurations.",
      },
    ],
    faqs: [
      {
        question: "Should I use api or implementation?",
        answer: "Use implementation by default. Use api only in a library whose public methods expose types from that dependency.",
      },
      {
        question: "How are Maven scopes mapped?",
        answer: "compile becomes implementation, runtime becomes runtimeOnly, provided becomes compileOnly and test becomes testImplementation.",
      },
    ],
  },

  "http-status": {
    seoTitle: "HTTP Status Codes Explained, with Spring Examples",
    about: [
      "Look up any HTTP status code to see what it means, when an API should return it, whether a client should retry, and which Spring HttpStatus constant to use. Search by number, by name or by the problem you are trying to signal.",
      "It is a quick reference when you design an API, review a controller, or decide how a client should react to an error.",
    ],
    steps: [
      "Type a code such as 409, a name such as conflict, or a problem such as rate limit.",
      "Optionally filter by class, from 1xx to 5xx.",
      "Read the explanation, retry advice and the Spring snippet.",
    ],
    troubleshooting: [
      {
        problem: "I am unsure whether to return 401 or 403.",
        fix: "Return 401 when the client is not authenticated or the credentials are invalid. Return 403 when the client is authenticated but not allowed to do this.",
      },
      {
        problem: "I am unsure whether to return 400 or 422.",
        fix: "Use 400 for a malformed request, such as invalid JSON. Many APIs use 422 when the request is well-formed but fails validation.",
      },
    ],
    faqs: [
      {
        question: "Which errors are safe to retry?",
        answer: "Usually 408, 429, 502, 503 and 504, with backoff and respecting any Retry-After header. Retry non-idempotent requests such as POST only when the API supports idempotency keys.",
      },
      {
        question: "What should a Spring error response body look like?",
        answer: "Spring Boot 3 supports RFC 9457 problem details through ProblemDetail, which gives clients a consistent error format.",
      },
    ],
  },

  "sql-formatter": {
    seoTitle: "SQL Formatter for PostgreSQL, MySQL and More",
    about: [
      "Format SQL queries with consistent indentation and keyword case. Dialects include PostgreSQL, MySQL, MariaDB, Oracle PL/SQL, SQL Server T-SQL, SQLite, BigQuery and Snowflake, so dialect-specific syntax is recognized.",
      "Readable SQL makes code reviews and slow-query investigations easier. The query is only formatted as text and never runs against a database.",
    ],
    steps: [
      "Paste your SQL.",
      "Choose the dialect that matches your database.",
      "Choose UPPER, lower or unchanged keywords, and 2 or 4 spaces of indentation.",
      "Select Format. The first run downloads the formatter.",
    ],
    troubleshooting: [
      {
        problem: "The formatter reports a parse error.",
        fix: "Choose the dialect of your database. Syntax such as PostgreSQL's :: casts or T-SQL's square-bracket identifiers is recognized only by the matching dialect.",
      },
      {
        problem: "Template placeholders such as ${id} break formatting.",
        fix: "Replace template syntax with standard placeholders such as ? or :id before formatting, then put it back.",
      },
    ],
    privacy: "SQL is formatted in your browser and never executed. Queries can still contain customer data in literals, so remove it before sharing.",
    faqs: [
      {
        question: "Does formatting change what the query does?",
        answer: "No. Only whitespace and, if you choose, keyword case change. String literals and identifiers are kept.",
      },
      {
        question: "Can it format stored procedures?",
        answer: "Procedural blocks format reasonably in the PL/SQL and T-SQL dialects. Check complex procedures by eye afterwards.",
      },
    ],
  },

  "sql-insert": {
    seoTitle: "JSON and CSV to SQL INSERT Statement Generator",
    about: [
      "Generate INSERT statements from a JSON array of objects or from CSV with a header row. Strings, numbers, booleans and nulls are escaped for PostgreSQL, MySQL or MariaDB, SQL Server, SQLite or Oracle, and identifiers are quoted correctly.",
      "You can group up to 100 or 1000 rows per statement and optionally add a CREATE TABLE statement with inferred column types. It is a quick way to build seed data or a test fixture.",
    ],
    steps: [
      "Paste JSON or CSV.",
      "Enter the table name, optionally with a schema such as app.customers.",
      "Choose the database, the number of rows per INSERT, and whether to add CREATE TABLE.",
      "Select Generate and copy the statements.",
    ],
    troubleshooting: [
      {
        problem: "Oracle rejects a multi-row INSERT.",
        fix: "Oracle does not support multi-row VALUES lists in every version, so the Oracle output always uses one statement per row.",
      },
      {
        problem: "The inferred column types are not what I want.",
        fix: "CREATE TABLE types are a starting point guessed from the data. Adjust lengths, precision and constraints before using the table in production.",
      },
    ],
    privacy: "The statements are generated in your browser and never executed.",
    faqs: [
      {
        question: "Are values safe from SQL injection?",
        answer: "Values are escaped for the chosen database, including quotes, and backslashes for MySQL. For application code, always use parameterized queries instead of generated SQL.",
      },
      {
        question: "What happens to nested JSON objects?",
        answer: "Nested objects and arrays are written as JSON text in a single column.",
      },
    ],
  },

  "sql-explain": {
    seoTitle: "SQL Query Checklist for Performance and Safety",
    about: [
      "Paste a SQL query to get a checklist of common performance and safety problems, such as SELECT *, functions on indexed columns, leading-wildcard LIKE, large OFFSET pagination, NOT IN with subqueries, and UPDATE or DELETE without WHERE. Each finding explains why it matters and what to try.",
      "It also gives you the EXPLAIN command for your database, so you can confirm the findings against the real query plan.",
    ],
    steps: [
      "Paste the query.",
      "Choose your database: PostgreSQL, MySQL, SQL Server, Oracle or other.",
      "Select Check.",
      "Work through the findings, then run the suggested EXPLAIN command on a non-production copy of your database.",
    ],
    troubleshooting: [
      {
        problem: "A finding does not apply to my query.",
        fix: "The checklist reads the query text without knowing your schema or data. Treat findings as prompts to check, and let the EXPLAIN plan decide.",
      },
      {
        problem: "No problems were found, but the query is still slow.",
        fix: "Many problems, such as missing indexes or stale statistics, only show up in the query plan. Run the EXPLAIN command shown in the checklist.",
      },
    ],
    privacy: "The query is analyzed as text in your browser. It is never sent to a database or executed.",
    faqs: [
      {
        question: "Does this replace EXPLAIN?",
        answer: "No. It catches common patterns quickly, while EXPLAIN shows what your database actually does with your schema and data.",
      },
      {
        question: "Is EXPLAIN ANALYZE safe to run?",
        answer: "EXPLAIN ANALYZE executes the query. Wrap data-changing statements in a transaction you roll back, and avoid running it on production.",
      },
    ],
  },

  "curl-builder": {
    seoTitle: "cURL Command Builder and Java HTTP Code",
    about: [
      "Fill in the method, URL, headers, body and authentication, and get a ready-to-run curl command for bash, PowerShell or Windows cmd. The same request can be written as Java HttpClient or Spring RestClient code.",
      "Quoting rules differ between shells, and that is where hand-written curl commands usually break. The builder escapes quotes for the shell you pick, and the command updates as you type.",
    ],
    steps: [
      "Choose the method and enter the full URL, including https://.",
      "Add headers, one per line as Name: value.",
      "Choose a body type and authentication if you need them.",
      "Pick the output format and copy the command or code.",
    ],
    troubleshooting: [
      {
        problem: "JSON quotes break in PowerShell.",
        fix: "Windows PowerShell 5.1 mangles double quotes passed to native programs. Use PowerShell 7.3 or later, or save the body to a file and send it with --data-binary @body.json.",
      },
      {
        problem: "curl in PowerShell behaves differently.",
        fix: "In Windows PowerShell, curl is an alias for Invoke-WebRequest. The builder writes curl.exe so the real curl runs.",
      },
      {
        problem: "The request works with -k but fails without it.",
        fix: "-k skips TLS certificate checks. Fix the certificate or trust your internal CA instead of using -k outside local testing.",
      },
    ],
    privacy: "The command is built in your browser. The request is never sent, so tokens and passwords you type stay on your machine. Avoid sharing commands that contain real credentials.",
    faqs: [
      {
        question: "Why does HEAD use -I instead of -X HEAD?",
        answer: "With -X HEAD, curl waits for a response body that never arrives. -I sends a proper HEAD request and prints the headers.",
      },
      {
        question: "Which Java versions does the generated code need?",
        answer: "The HttpClient code needs Java 11 or later. The RestClient code needs Spring Framework 6.1, which ships with Spring Boot 3.2 and later.",
      },
    ],
  },

  "header-parser": {
    seoTitle: "HTTP Security Header Analyzer and Checker",
    about: [
      "Paste HTTP response headers to check security headers such as Strict-Transport-Security, Content-Security-Policy and X-Content-Type-Options, cookie attributes, caching rules, CORS settings and version leaks. Request headers are recognized too, and checked for credentials and tracing headers.",
      "Copy headers from your browser's DevTools Network tab or from curl -i output. Authorization values, API keys and cookie values are redacted in the output by default.",
    ],
    steps: [
      "Paste the headers, optionally starting with the status line, such as HTTP/1.1 200 OK.",
      "Keep Redact secrets on if you plan to share the result.",
      "Select Analyze.",
      "Fix Problems first, then Warnings.",
    ],
    troubleshooting: [
      {
        problem: "Some lines were skipped.",
        fix: "Every header must look like Name: value. Response bodies and blank-line separators are ignored, and the skipped line numbers are listed.",
      },
      {
        problem: "Response headers were analyzed as request headers.",
        fix: "Start the input with the status line, such as HTTP/2 200, so the tool knows it is a response.",
      },
    ],
    privacy: "Headers are analyzed in your browser. No request is made to your site, so the tool checks only the headers you paste.",
    faqs: [
      {
        question: "Why is Access-Control-Allow-Origin: * with credentials a problem?",
        answer: "Browsers refuse that combination. To allow credentials, return the specific requesting origin and add Vary: Origin.",
      },
      {
        question: "Do I still need X-XSS-Protection?",
        answer: "No. Modern browsers have removed the XSS auditor. Set the header to 0 or remove it, and rely on Content-Security-Policy.",
      },
    ],
  },

  "openapi-viewer": {
    seoTitle: "OpenAPI and Swagger Viewer: List Endpoints",
    about: [
      "Paste an OpenAPI 3 or Swagger 2.0 document, in JSON or YAML, and get a readable overview: servers, security schemes, and every endpoint grouped by tag with its parameters, request body, responses and security. Deprecated operations are marked.",
      "References inside the document, such as #/components/schemas/Order, are resolved. References to other files or URLs are listed but never downloaded, so the viewer makes no network requests.",
    ],
    steps: [
      "Paste the document, or pick an example.",
      "Choose Full for details, or Endpoints only for a compact list.",
      "Select View.",
      "Copy or search the overview.",
    ],
    troubleshooting: [
      {
        problem: "The tool says this is not an OpenAPI document.",
        fix: "The document needs a top-level openapi or swagger field. Check that you pasted the whole file and not only the paths section.",
      },
      {
        problem: "Some schemas show as a name only.",
        fix: "Schemas are shown by their reference name, such as Order. Schemas defined in other files are listed under External references.",
      },
    ],
    privacy: "The document is parsed in your browser. External $ref URLs are never fetched, so a document cannot make the page contact other servers.",
    faqs: [
      {
        question: "Can it load a spec from a URL?",
        answer: "No, by design. Paste the document instead, so internal API descriptions are not requested from the page.",
      },
      {
        question: "Does it validate the document?",
        answer: "It reports documents that cannot be parsed or have no openapi or swagger field, but it is not a full OpenAPI validator.",
      },
    ],
  },

  "log-parser": {
    seoTitle: "Structured Log Parser for JSON and Spring Logs",
    about: [
      "Paste application logs to see them as a readable table. The parser understands JSON lines, including nested ECS fields, logfmt key=value lines, the Spring Boot 2 and 3 console formats and Logback's default pattern. Stack trace lines stay attached to the entry they belong to.",
      "Filter by minimum level or by trace ID to follow one request across services, or switch to JSON output for further processing. Up to 20,000 lines can be pasted at once.",
    ],
    steps: [
      "Paste the log lines, or pick an example.",
      "Leave Format on Detect, or choose one if detection guesses wrong.",
      "Optionally set a minimum level or a trace ID filter.",
      "Select Parse, then read the table or download the result.",
    ],
    troubleshooting: [
      {
        problem: "No line matched a known log format.",
        fix: "Custom Logback patterns may not match. Switch your application to structured JSON logging, which Spring Boot 3.4 and later support with logging.structured.format.console.",
      },
      {
        problem: "Trace IDs are missing.",
        fix: "Trace IDs appear only when tracing is set up, for example with Micrometer Tracing. Fields named traceId, trace_id or trace.id are recognized.",
      },
    ],
    privacy: "Logs often hold personal data and tokens. Parsing happens in your browser and nothing is uploaded, but redact logs before sharing them.",
    faqs: [
      {
        question: "Which level names are understood?",
        answer: "TRACE, DEBUG, INFO, WARN, ERROR and FATAL, aliases such as WARNING, and numeric levels from pino and bunyan, such as 30 for INFO.",
      },
      {
        question: "Can it read several formats at once?",
        answer: "Yes. With Format set to Detect, each line is matched separately, and the summary counts the lines of each format.",
      },
    ],
  },

  "correlation-id": {
    seoTitle: "Correlation ID and W3C traceparent Generator",
    about: [
      "Generate IDs for tracing a request across services: W3C traceparent values, Zipkin b3 single headers, or UUID v4 and v7 correlation IDs. You can add the header name to each line and validate a traceparent you already have.",
      "Spring Boot 3 with Micrometer Tracing reads and propagates traceparent by default. Sending a known traceparent in a test request lets you search for that trace ID in the logs of every service it passed through.",
    ],
    steps: [
      "Choose the format: W3C traceparent, UUID v4, UUID v7 or Zipkin b3.",
      "Enter how many IDs you need, up to 500.",
      "Choose whether they are sampled and whether to include the header name.",
      "Select Generate, then copy the IDs into your request headers.",
    ],
    troubleshooting: [
      {
        problem: "My traceparent is rejected by the checker.",
        fix: "It must be 00, a 32-character trace ID, a 16-character parent ID and 2-character flags, all lowercase hex and separated by hyphens. All-zero IDs are invalid.",
      },
      {
        problem: "The trace does not show up in my tracing backend.",
        fix: "Set the sampled flag to 01. With 00, services propagate the IDs but usually do not record the trace.",
      },
    ],
    privacy: "IDs come from your browser's cryptographically secure random source (crypto.getRandomValues). Nothing is requested from a server.",
    faqs: [
      {
        question: "What is the difference between a trace ID and a correlation ID?",
        answer: "A trace ID follows the W3C or Zipkin standard and is understood by tracing libraries. A correlation ID is usually a custom header, such as X-Correlation-ID, that your own code logs and forwards.",
      },
      {
        question: "Should I use traceparent or b3?",
        answer: "Use traceparent for new systems, because it is the W3C standard. Use b3 only when an older system understands nothing else.",
      },
    ],
  },
};
