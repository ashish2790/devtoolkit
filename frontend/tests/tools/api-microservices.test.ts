import { describe, expect, it } from "vitest";
import { DEFAULT_CURL_FORM, buildRequest, render, type CurlForm } from "@/features/tools/api/curl";
import { analyzeHeaders, parseHeaders, redactValue } from "@/features/tools/api/headers";
import { summarizeSpec, viewOpenApi, parseSpecText } from "@/features/tools/api/openapi";
import { analyzeLogs, normalizeLevel, parseLogs } from "@/features/tools/microservices/logs";
import { generateCorrelationId, generateCorrelationIds, parseTraceparent } from "@/features/tools/microservices/correlation";

const form = (f: Partial<CurlForm>): CurlForm => ({ ...DEFAULT_CURL_FORM, headers: "", ...f });

function built(f: Partial<CurlForm>) {
  const r = buildRequest(form(f));
  if (!r.ok) throw new Error(r.error);
  return r;
}

describe("cURL builder", () => {
  it("builds a GET without -X and quotes for bash", () => {
    const { request } = built({ url: "https://api.example.com/a?b=c", headers: "Accept: application/json" });
    const { code } = render(request, "bash");
    expect(code).toBe("curl -L \\\n  'https://api.example.com/a?b=c' \\\n  -H 'Accept: application/json'");
  });

  it("escapes single quotes for bash and PowerShell", () => {
    const { request } = built({ method: "POST", url: "https://x.test", bodyType: "raw", body: "it's" });
    expect(render(request, "bash").code).toContain(`--data-raw 'it'\\''s'`);
    expect(render(request, "powershell").code).toContain("--data-raw 'it''s'");
    expect(render(request, "powershell").code.startsWith("curl.exe ")).toBe(true);
  });

  it("validates JSON bodies and adds Content-Type", () => {
    expect(buildRequest(form({ method: "POST", url: "https://x.test", bodyType: "json", body: "{bad" })).ok).toBe(false);
    const { request } = built({ method: "POST", url: "https://x.test", bodyType: "json", body: '{"a":1}' });
    expect(request.headers).toContainEqual(["Content-Type", "application/json"]);
    expect(render(request, "bash").code).not.toContain("-X POST");
  });

  it("uses -I for HEAD and -X for other non-default methods", () => {
    expect(render(built({ method: "HEAD", url: "https://x.test" }).request, "bash").code).toContain("-I");
    expect(render(built({ method: "DELETE", url: "https://x.test" }).request, "bash").code).toContain("-X DELETE");
  });

  it("rejects bad URLs, header lines and non-http schemes", () => {
    expect(buildRequest(form({ url: "example.com" })).ok).toBe(false);
    expect(buildRequest(form({ url: "file:///etc/passwd" })).ok).toBe(false);
    expect(buildRequest(form({ url: "https://x.test", headers: "no colon here" })).ok).toBe(false);
  });

  it("warns about credentials and -k", () => {
    const r = built({ url: "https://x.test", auth: "bearer", token: "t", insecure: true });
    expect(r.warnings.join(" ")).toMatch(/TLS/);
    expect(r.warnings.join(" ")).toMatch(/credentials/);
  });

  it("generates Java HttpClient and Spring RestClient code", () => {
    const { request } = built({
      method: "POST",
      url: "https://x.test/token",
      bodyType: "form",
      body: "a=1 2\nb=&",
      auth: "basic",
      username: "u",
      password: "p",
    });
    const java = render(request, "java").code;
    expect(java).toContain('.header("Authorization", "Basic dTpw")');
    expect(java).toContain('HttpRequest.BodyPublishers.ofString("a=1%202&b=%26")');
    expect(render(request, "restclient").code).toContain('setBasicAuth("u", "p")');
    expect(render(request, "bash").code).toContain("--data-urlencode 'a=1 2'");
  });
});

describe("HTTP header analyzer", () => {
  it("parses status line, folded lines and invalid lines", () => {
    const parsed = parseHeaders("HTTP/1.1 404 Not Found\nX-Long: a\n  b\n???\nServer: x");
    expect(parsed.start).toEqual({ kind: "status", code: 404, reason: "Not Found" });
    expect(parsed.headers).toEqual([
      { name: "X-Long", value: "a b" },
      { name: "Server", value: "x" },
    ]);
    expect(parsed.invalid).toEqual([4]);
  });

  it("redacts credentials but keeps cookie attributes", () => {
    expect(redactValue("Authorization", "Bearer abc.def")).toBe("Bearer …(redacted)");
    expect(redactValue("Set-Cookie", "SID=123; Secure; HttpOnly")).toBe("SID=…(redacted); Secure; HttpOnly");
    expect(redactValue("Cookie", "a=1; b=2")).toBe("a=…; b=…");
  });

  it("flags weak response headers", () => {
    const result = analyzeHeaders(
      "HTTP/1.1 200 OK\nServer: nginx/1.18.0\nSet-Cookie: SID=1; SameSite=None\nCache-Control: public\nAccess-Control-Allow-Origin: *\nAccess-Control-Allow-Credentials: true",
      { redact: true },
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.output).toContain("[Warning] Strict-Transport-Security is missing");
    expect(result.output).toContain("[Problem] SID: SameSite=None requires Secure");
    expect(result.output).toContain("[Problem] A response that sets cookies is marked cacheable");
    expect(result.output).toContain("[Problem] Access-Control-Allow-Origin: * cannot be combined");
    expect(result.output).toContain("Server header reveals a version");
    expect(result.output).not.toContain("SID=1");
  });

  it("detects request headers and shows raw values when redaction is off", () => {
    const result = analyzeHeaders("GET / HTTP/1.1\nHost: x\nAuthorization: Bearer secret", { redact: false });
    if (!result.ok) throw new Error(result.error);
    expect(result.message).toMatch(/as a request/);
    expect(result.output).toContain("Authorization: Bearer secret");
  });

  it("errors when nothing looks like a header", () => {
    expect(analyzeHeaders("hello world", { redact: true }).ok).toBe(false);
  });
});

const OPENAPI_YAML = `openapi: 3.1.0
info: { title: Shop, version: "2" }
servers: [{ url: https://api.shop.test }]
components:
  securitySchemes:
    bearer: { type: http, scheme: bearer }
  parameters:
    Id: { name: id, in: path, required: true, schema: { type: string, format: uuid } }
  schemas:
    Item: { type: object }
paths:
  /items/{id}:
    parameters: [{ $ref: '#/components/parameters/Id' }]
    get:
      tags: [Items]
      operationId: getItem
      summary: Get an item
      responses:
        '200': { description: OK, content: { application/json: { schema: { $ref: '#/components/schemas/Item' } } } }
        '404': { $ref: 'https://shared.example.com/responses.yaml#/NotFound' }
    put:
      deprecated: true
      requestBody:
        required: true
        content: { application/json: { schema: { type: array, items: { $ref: '#/components/schemas/Item' } } } }
      responses: { '204': { description: Updated } }
`;

describe("OpenAPI viewer", () => {
  it("summarizes OpenAPI 3 documents and resolves local refs", () => {
    const parsed = parseSpecText(OPENAPI_YAML);
    if (!parsed.ok) throw new Error(parsed.error);
    const result = summarizeSpec(parsed.value);
    if (!result.ok) throw new Error(result.error);
    const { summary } = result;
    expect(summary.spec).toBe("OpenAPI 3.1.0");
    expect(summary.servers).toEqual(["https://api.shop.test"]);
    expect(summary.securitySchemes).toEqual(["bearer (HTTP bearer)"]);
    expect(summary.endpoints.map((e) => `${e.method} ${e.path}`)).toEqual(["GET /items/{id}", "PUT /items/{id}"]);
    const [get, put] = summary.endpoints;
    expect(get.parameters).toEqual(["id (path, required): string(uuid)"]);
    expect(get.responses).toEqual(["200 Item", "404"]);
    expect(put.requestBody).toBe("application/json → Item[] (required)");
    expect(put.deprecated).toBe(true);
    expect(summary.externalRefs).toEqual(["https://shared.example.com/responses.yaml#/NotFound"]);
  });

  it("formats the overview and notes unfetched external refs", () => {
    const result = viewOpenApi(OPENAPI_YAML, { detail: "full" });
    if (!result.ok) throw new Error(result.error);
    expect(result.output).toContain("Shop 2 (OpenAPI 3.1.0)");
    expect(result.output).toMatch(/GET\s+\/items\/\{id\}\s+Get an item {2}\(getItem\)/);
    expect(result.output).toContain("Request body: application/json → Item[] (required)");
    expect(result.output).toContain("External references (not fetched)");
    expect(result.message).toBe("Found 2 endpoints, 1 deprecated. External references were listed but not fetched.");
    const summary = viewOpenApi(OPENAPI_YAML, { detail: "summary" });
    expect(summary.ok && summary.output).not.toContain("Parameters:");
  });

  it("supports Swagger 2.0 body parameters and host", () => {
    const doc = {
      swagger: "2.0",
      info: { title: "Old", version: "1" },
      host: "old.test",
      basePath: "/api",
      paths: { "/u": { post: { parameters: [{ in: "body", name: "b", schema: { $ref: "#/definitions/U" } }], responses: { "201": { schema: { $ref: "#/definitions/U" } } } } } },
    };
    const result = summarizeSpec(doc);
    if (!result.ok) throw new Error(result.error);
    expect(result.summary.servers).toEqual(["https://old.test/api"]);
    expect(result.summary.endpoints[0].requestBody).toBe("U");
    expect(result.summary.endpoints[0].responses).toEqual(["201 U"]);
  });

  it("rejects documents that are not OpenAPI", () => {
    expect(viewOpenApi('{"name": "x"}', { detail: "full" }).ok).toBe(false);
    expect(viewOpenApi("a: [", { detail: "full" }).ok).toBe(false);
  });
});

describe("structured log parser", () => {
  it("normalizes level names and numeric levels", () => {
    expect(normalizeLevel("warning")).toBe("WARN");
    expect(normalizeLevel(50)).toBe("ERROR");
    expect(normalizeLevel("30")).toBe("INFO");
  });

  it("parses JSON lines, including nested ECS fields", () => {
    const [a, b] = parseLogs(
      '{"@timestamp":"t1","level":"info","logger_name":"L","traceId":"abc","message":"hi","orderId":42}\n{"log":{"level":"error"},"trace":{"id":"def"},"message":"boom","time":1700000000000}',
      "auto",
    );
    expect(a).toMatchObject({ source: "json", timestamp: "t1", level: "INFO", logger: "L", traceId: "abc", message: "hi", fields: { orderId: "42" } });
    expect(b).toMatchObject({ level: "ERROR", traceId: "def", message: "boom", timestamp: "2023-11-14T22:13:20.000Z" });
  });

  it("parses Spring Boot 3 lines with correlation and keeps stack traces together", () => {
    const entries = parseLogs(
      "2026-03-01T10:15:35.551+01:00 ERROR 12345 --- [orders] [nio-8080-exec-3] [4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7] c.e.OrderService   : Order failed\njava.lang.IllegalStateException: x\n\tat a.B.c(B.java:1)",
      "auto",
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      source: "spring",
      level: "ERROR",
      thread: "nio-8080-exec-3",
      logger: "c.e.OrderService",
      traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
      spanId: "00f067aa0ba902b7",
      fields: { app: "orders", pid: "12345" },
    });
    expect(entries[0].message).toBe("Order failed\njava.lang.IllegalStateException: x\n\tat a.B.c(B.java:1)");
  });

  it("parses Sleuth-style Spring Boot 2 and Logback lines", () => {
    const [sleuth, logback] = parseLogs(
      "2021-01-01 10:15:30.123  INFO [app,5f1b2c3d4e5f6a7b,5f1b2c3d4e5f6a7b] 999 --- [main] c.e.Demo : started\n10:15:30.123 [main] WARN  c.e.Demo - careful",
      "auto",
    );
    expect(sleuth).toMatchObject({ level: "INFO", traceId: "5f1b2c3d4e5f6a7b", thread: "main", logger: "c.e.Demo", message: "started" });
    expect(logback).toMatchObject({ level: "WARN", thread: "main", logger: "c.e.Demo", message: "careful" });
  });

  it("parses logfmt with quoted values", () => {
    const [e] = parseLogs('time=t level=error msg="upstream \\"pay\\" timeout" status=504 trace_id=abc', "logfmt");
    expect(e).toMatchObject({ source: "logfmt", level: "ERROR", message: 'upstream "pay" timeout', traceId: "abc", fields: { status: "504" } });
  });

  it("filters by level and trace ID, and outputs JSON", () => {
    const input = '{"level":"info","message":"a","traceId":"t1"}\n{"level":"error","message":"b","traceId":"t2"}\n{"level":"warn","message":"c","traceId":"t1"}';
    const warn = analyzeLogs(input, { format: "auto", level: "warn", output: "json", trace: "" });
    if (!warn.ok) throw new Error(warn.error);
    expect((JSON.parse(warn.output) as { message: string }[]).map((e) => e.message)).toEqual(["b", "c"]);
    expect(warn.message).toContain("Showing 2 after filters.");

    const trace = analyzeLogs(input, { format: "auto", level: "all", output: "table", trace: "T1" });
    expect(trace.ok && trace.output.split("\n")).toHaveLength(2);
  });

  it("rejects input with no recognizable lines and very long input", () => {
    expect(analyzeLogs("just some text", { format: "auto", level: "all", output: "table", trace: "" }).ok).toBe(false);
    expect(analyzeLogs("\n".repeat(20_001), { format: "auto", level: "all", output: "table", trace: "" }).ok).toBe(false);
  });
});

describe("correlation IDs", () => {
  const zeros = (n: number) => new Uint8Array(n);
  const ones = (n: number) => new Uint8Array(n).fill(0xab);

  it("generates valid traceparent values and skips all-zero IDs", () => {
    let calls = 0;
    const random = (n: number) => (calls++ === 0 ? zeros(n) : ones(n));
    const id = generateCorrelationId("traceparent", true, random);
    expect(id).toBe(`00-${"ab".repeat(16)}-${"ab".repeat(8)}-01`);
    expect(parseTraceparent(id)).toMatchObject({ ok: true, sampled: true });
    expect(generateCorrelationId("traceparent", false)).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-00$/);
  });

  it("generates b3 and UUID formats, optionally with header names", () => {
    expect(generateCorrelationId("b3", true)).toMatch(/^[0-9a-f]{32}-[0-9a-f]{16}-1$/);
    expect(generateCorrelationId("uuid-v4", true)).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(generateCorrelationId("uuid-v7", true)).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    const ids = generateCorrelationIds({ format: "uuid-v4", count: 3, sampled: true, withHeader: true });
    expect(ids).toHaveLength(3);
    expect(ids[0]).toMatch(/^X-Correlation-ID: /);
    expect(new Set(ids).size).toBe(3);
  });

  it("validates traceparent values", () => {
    expect(parseTraceparent("traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-00")).toMatchObject({ ok: true, sampled: false });
    expect(parseTraceparent(`00-${"0".repeat(32)}-00f067aa0ba902b7-01`).ok).toBe(false);
    expect(parseTraceparent("00-4BF92F3577B34DA6A3CE929D0E0E4736-00f067aa0ba902b7-01")).toEqual({ ok: false, error: "traceparent must use lowercase hex." });
    expect(parseTraceparent("ff-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01").ok).toBe(false);
    expect(parseTraceparent("nope").ok).toBe(false);
  });
});
