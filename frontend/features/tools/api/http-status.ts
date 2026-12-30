import { normalize } from "../search";

export type StatusClass = "1xx" | "2xx" | "3xx" | "4xx" | "5xx";

export type HttpStatusInfo = {
  code: number;
  /** Reason phrase as defined in RFC 9110 (or the RFC that introduced the code). */
  phrase: string;
  meaning: string;
  guidance: string;
  /** Spring's HttpStatus constant, where one exists in all supported Spring versions. */
  spring?: string;
  /** Safe for a client to retry automatically (with backoff). */
  retryable?: boolean;
};

export const STATUS_CLASSES: { id: StatusClass; label: string; summary: string }[] = [
  { id: "1xx", label: "1xx Informational", summary: "The request was received and processing continues." },
  { id: "2xx", label: "2xx Success", summary: "The request succeeded." },
  { id: "3xx", label: "3xx Redirection", summary: "Further action is needed, usually following another URL." },
  { id: "4xx", label: "4xx Client error", summary: "The request has a problem the client must fix." },
  { id: "5xx", label: "5xx Server error", summary: "The server failed to handle a valid request." },
];

export const HTTP_STATUSES: readonly HttpStatusInfo[] = [
  { code: 100, phrase: "Continue", spring: "CONTINUE", meaning: "The server received the headers and the client may send the body.", guidance: "Sent in response to Expect: 100-continue so large uploads are not sent to a server that would reject them." },
  { code: 101, phrase: "Switching Protocols", spring: "SWITCHING_PROTOCOLS", meaning: "The server is switching to the protocol the client asked for in the Upgrade header.", guidance: "Seen when a connection upgrades to WebSocket." },
  { code: 103, phrase: "Early Hints", meaning: "Preliminary headers, usually Link preload hints, sent before the final response.", guidance: "Lets browsers start loading CSS and fonts while the server is still rendering." },

  { code: 200, phrase: "OK", spring: "OK", meaning: "The request succeeded and the response contains the result.", guidance: "Default for successful GET, and for PUT or PATCH that return the updated resource." },
  { code: 201, phrase: "Created", spring: "CREATED", meaning: "A new resource was created.", guidance: "Return it from POST with a Location header pointing to the new resource: ResponseEntity.created(uri).body(dto)." },
  { code: 202, phrase: "Accepted", spring: "ACCEPTED", meaning: "The request was accepted for processing, which has not finished.", guidance: "Use for asynchronous work; return a status URL the client can poll." },
  { code: 204, phrase: "No Content", spring: "NO_CONTENT", meaning: "The request succeeded and there is no body.", guidance: "Common for DELETE and for PUT that return nothing: ResponseEntity.noContent().build()." },
  { code: 206, phrase: "Partial Content", spring: "PARTIAL_CONTENT", meaning: "The response contains only the byte range the client requested.", guidance: "Used for resumable downloads and video streaming with the Range header." },

  { code: 301, phrase: "Moved Permanently", spring: "MOVED_PERMANENTLY", meaning: "The resource has a new permanent URL.", guidance: "Clients may change POST to GET when following it; use 308 to keep the method." },
  { code: 302, phrase: "Found", spring: "FOUND", meaning: "The resource is temporarily at another URL.", guidance: "Historically ambiguous about the method; prefer 303 or 307 in new APIs." },
  { code: 303, phrase: "See Other", spring: "SEE_OTHER", meaning: "The result is available at another URL, to be fetched with GET.", guidance: "Use after a form POST to redirect to a result page (Post/Redirect/Get)." },
  { code: 304, phrase: "Not Modified", spring: "NOT_MODIFIED", meaning: "The cached copy is still valid.", guidance: "Returned for conditional requests with If-None-Match or If-Modified-Since; there is no body." },
  { code: 307, phrase: "Temporary Redirect", spring: "TEMPORARY_REDIRECT", meaning: "Repeat the request at another URL, keeping the method and body.", guidance: "Temporary redirect that keeps POST as POST." },
  { code: 308, phrase: "Permanent Redirect", spring: "PERMANENT_REDIRECT", meaning: "The resource moved permanently; keep the method and body.", guidance: "Permanent redirect that keeps POST as POST." },

  { code: 400, phrase: "Bad Request", spring: "BAD_REQUEST", meaning: "The request is malformed or invalid.", guidance: "In Spring Boot: malformed JSON (HttpMessageNotReadableException), failed @Valid validation or a wrong parameter type. Return details as Problem Details (RFC 9457)." },
  { code: 401, phrase: "Unauthorized", spring: "UNAUTHORIZED", meaning: "Authentication is missing or invalid.", guidance: "Means unauthenticated. Include a WWW-Authenticate header. Use 403 when the user is known but not allowed." },
  { code: 402, phrase: "Payment Required", meaning: "Reserved for future use; some APIs use it for billing limits.", guidance: "Not standardized; document it clearly if your API uses it." },
  { code: 403, phrase: "Forbidden", spring: "FORBIDDEN", meaning: "The server understood the request but refuses to allow it.", guidance: "The user is authenticated but lacks permission. In Spring Security, a missing CSRF token on POST also returns 403." },
  { code: 404, phrase: "Not Found", spring: "NOT_FOUND", meaning: "The resource does not exist, or the server will not reveal it.", guidance: "Also used instead of 403 to avoid revealing that a resource exists. Check the path, context path and controller mapping." },
  { code: 405, phrase: "Method Not Allowed", spring: "METHOD_NOT_ALLOWED", meaning: "The URL exists but does not support this HTTP method.", guidance: "Include an Allow header. In Spring, the mapping exists for a different method (for example @GetMapping vs POST)." },
  { code: 406, phrase: "Not Acceptable", spring: "NOT_ACCEPTABLE", meaning: "The server cannot produce a format the client accepts.", guidance: "Check the Accept header against the controller's produces and the available message converters." },
  { code: 407, phrase: "Proxy Authentication Required", meaning: "The client must authenticate with a proxy first.", guidance: "Seen behind corporate proxies; configure proxy credentials in the HTTP client." },
  { code: 408, phrase: "Request Timeout", spring: "REQUEST_TIMEOUT", retryable: true, meaning: "The server timed out waiting for the request.", guidance: "Safe to retry. Often caused by slow uploads or idle keep-alive connections." },
  { code: 409, phrase: "Conflict", spring: "CONFLICT", meaning: "The request conflicts with the current state of the resource.", guidance: "Use for duplicate creates, version conflicts and invalid state transitions." },
  { code: 410, phrase: "Gone", spring: "GONE", meaning: "The resource existed but was removed permanently.", guidance: "Stronger than 404: tells clients and search engines not to try again." },
  { code: 411, phrase: "Length Required", meaning: "The server requires a Content-Length header.", guidance: "Send Content-Length, or use chunked transfer encoding if the server allows it." },
  { code: 412, phrase: "Precondition Failed", spring: "PRECONDITION_FAILED", meaning: "A condition in the request headers was not met.", guidance: "Returned when If-Match does not match the current ETag: optimistic locking for updates." },
  { code: 413, phrase: "Content Too Large", meaning: "The request body is larger than the server allows.", guidance: "In Spring Boot, raise spring.servlet.multipart.max-file-size and max-request-size, and check proxy limits such as nginx client_max_body_size." },
  { code: 414, phrase: "URI Too Long", meaning: "The URL is longer than the server will process.", guidance: "Move large inputs from query parameters into a POST body." },
  { code: 415, phrase: "Unsupported Media Type", spring: "UNSUPPORTED_MEDIA_TYPE", meaning: "The server does not support the request body's format.", guidance: "Check the Content-Type header (for example application/json) against the controller's consumes." },
  { code: 416, phrase: "Range Not Satisfiable", meaning: "The requested byte range is outside the resource.", guidance: "The Range header asks for bytes past the end of the file." },
  { code: 418, phrase: "I'm a teapot", meaning: "An April Fools' joke from RFC 2324, kept for fun.", guidance: "Do not use it in real APIs." },
  { code: 422, phrase: "Unprocessable Content", meaning: "The request is well-formed but semantically invalid.", guidance: "Some APIs use it for business validation failures instead of 400. Pick one convention and document it." },
  { code: 425, phrase: "Too Early", meaning: "The server will not process a request that might be replayed.", guidance: "Related to TLS 1.3 early data; retry after the handshake completes." },
  { code: 426, phrase: "Upgrade Required", meaning: "The client must switch to another protocol.", guidance: "The Upgrade header says which protocol, for example a newer TLS or HTTP version." },
  { code: 428, phrase: "Precondition Required", meaning: "The server requires a conditional request.", guidance: "Send If-Match with the resource's ETag to prevent lost updates." },
  { code: 429, phrase: "Too Many Requests", spring: "TOO_MANY_REQUESTS", retryable: true, meaning: "The client exceeded a rate limit.", guidance: "Retry after the Retry-After header's delay, with exponential backoff and jitter." },
  { code: 431, phrase: "Request Header Fields Too Large", meaning: "The headers, often cookies, are too large.", guidance: "Clear large cookies, or raise server.max-http-request-header-size in Spring Boot." },
  { code: 451, phrase: "Unavailable For Legal Reasons", meaning: "The resource is blocked for legal reasons.", guidance: "Used for censorship or legal takedowns (RFC 7725)." },

  { code: 500, phrase: "Internal Server Error", spring: "INTERNAL_SERVER_ERROR", meaning: "An unexpected error occurred on the server.", guidance: "Usually an unhandled exception. Check the server logs for the stack trace, and never return stack traces to clients." },
  { code: 501, phrase: "Not Implemented", spring: "NOT_IMPLEMENTED", meaning: "The server does not support the functionality required.", guidance: "Use for methods or features that are not built yet." },
  { code: 502, phrase: "Bad Gateway", spring: "BAD_GATEWAY", retryable: true, meaning: "A gateway or proxy got an invalid response from the upstream server.", guidance: "The service behind the load balancer crashed, restarted or closed the connection. Check upstream health and logs." },
  { code: 503, phrase: "Service Unavailable", spring: "SERVICE_UNAVAILABLE", retryable: true, meaning: "The server is temporarily unable to handle requests.", guidance: "Overload, maintenance or a failing health check. Honor Retry-After and use a circuit breaker." },
  { code: 504, phrase: "Gateway Timeout", spring: "GATEWAY_TIMEOUT", retryable: true, meaning: "A gateway or proxy did not get a response from upstream in time.", guidance: "The upstream call is slower than the proxy's timeout. Check slow queries and set aligned timeouts across hops." },
  { code: 505, phrase: "HTTP Version Not Supported", meaning: "The server does not support the HTTP version used.", guidance: "Rare; check client and proxy HTTP version settings." },
];

export function statusClass(code: number): StatusClass {
  return `${Math.floor(code / 100)}xx` as StatusClass;
}

export function springSnippet(s: HttpStatusInfo): string {
  return s.spring ? `HttpStatus.${s.spring}` : `HttpStatus.valueOf(${s.code})`;
}

/** Matches by exact code, code prefix ("4", "40"), phrase or description words. */
export function searchStatuses(query: string, cls: StatusClass | null = null): HttpStatusInfo[] {
  const pool = cls ? HTTP_STATUSES.filter((s) => statusClass(s.code) === cls) : [...HTTP_STATUSES];
  const q = normalize(query);
  if (!q) return pool;
  if (/^\d{1,3}$/.test(q)) return pool.filter((s) => String(s.code).startsWith(q));
  const tokens = q.split(/\s+/);
  return pool.filter((s) => {
    const text = normalize(`${s.code} ${s.phrase} ${s.meaning} ${s.guidance} ${s.spring ?? ""}`);
    return tokens.every((t) => text.includes(t));
  });
}
