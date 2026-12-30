import { describe, expect, it } from "vitest";
import { analyzeStackTrace, isApplicationFrame, parseStackTrace } from "@/features/tools/java/stacktrace";

const analyze = (input: string, appPackage = "") => {
  const result = analyzeStackTrace(input, { appPackage });
  if (!result.ok) throw new Error(result.error);
  return result;
};

const STARTUP = `org.springframework.beans.factory.UnsatisfiedDependencyException: Error creating bean with name 'orderController'
\tat org.springframework.boot.SpringApplication.run(SpringApplication.java:335)
\tat com.example.orders.OrdersApplication.main(OrdersApplication.java:10)
Caused by: org.springframework.beans.factory.BeanCreationException: Error creating bean with name 'dataSource'
\tat org.springframework.beans.factory.support.ConstructorResolver.instantiate(ConstructorResolver.java:657)
\t... 21 common frames omitted
Caused by: java.net.ConnectException: Connection refused
\tat java.base/sun.nio.ch.Net.pollConnect(Native Method)
\tat org.postgresql.core.PGStream.<init>(PGStream.java:98)
\t... 35 more`;

describe("parseStackTrace", () => {
  it("reads exceptions, causes, frames and omitted counts", () => {
    const [top, cause, root] = parseStackTrace(STARTUP);
    expect([top.relation, cause.relation, root.relation]).toEqual(["top", "cause", "cause"]);
    expect(root.type).toBe("java.net.ConnectException");
    expect(root.frames[0]).toEqual({ className: "sun.nio.ch.Net", method: "pollConnect", location: "Native Method" });
    expect(root.frames[1].method).toBe("<init>");
    expect(cause.omitted + root.omitted).toBe(56);
  });

  it("handles class-loader prefixes, multi-line messages and suppressed exceptions", () => {
    const [t, suppressed] = parseStackTrace(
      [
        'Exception in thread "main" java.lang.IllegalStateException: first line',
        "second line of the message",
        "\tat app//com.example.App.run(App.java:5)",
        "\tSuppressed: java.io.IOException: close failed",
        "\t\tat com.example.Res.close(Res.java:9)",
      ].join("\n"),
    );
    expect(t.message).toBe("first line\nsecond line of the message");
    expect(t.frames[0].className).toBe("com.example.App");
    expect(suppressed.relation).toBe("suppressed");
  });
});

describe("analyzeStackTrace", () => {
  it("names the root cause, the first frame in your code and the chain", () => {
    const result = analyze(STARTUP);
    expect(result.output).toContain("Root cause\njava.net.ConnectException: Connection refused");
    expect(result.output).toContain("Where to look\ncom.example.orders.OrdersApplication.main(OrdersApplication.java:10)");
    expect(result.output).toContain("3. ConnectException: Connection refused  ← root cause");
    expect(result.output).toContain("could not reach another system");
    expect(result.output).toContain("56 omitted as duplicates");
    expect(result.message).toBe("Root cause: ConnectException. First frame in your code: OrdersApplication.main(OrdersApplication.java:10).");
  });

  it("explains helpful NullPointerException messages", () => {
    const result = analyze(
      'java.lang.NullPointerException: Cannot invoke "com.example.Customer.getEmail()" because "customer" is null\n\tat com.example.OrderService.notify(OrderService.java:58)',
    );
    expect(result.output).toContain('"customer" was null when the code tried to use com.example.Customer.getEmail()');
  });

  it("narrows 'your code' with an application package", () => {
    const trace = [
      "java.lang.IllegalArgumentException: bad",
      "\tat com.vendor.sdk.Client.call(Client.java:1)",
      "\tat com.example.app.Billing.charge(Billing.java:2)",
    ].join("\n");
    expect(analyze(trace).output).toContain("Where to look\ncom.vendor.sdk.Client.call(Client.java:1)");
    expect(analyze(trace, "com.example").output).toContain("Where to look\ncom.example.app.Billing.charge(Billing.java:2)");
  });

  it("detects repeating frames in a StackOverflowError", () => {
    const frame = "\tat com.example.Tree.depth(Tree.java:12)";
    const result = analyze(["java.lang.StackOverflowError", frame, frame, frame].join("\n"));
    expect(result.output).toContain("com.example.Tree.depth(Tree.java:12) appears 3 times");
  });

  it("ignores generated proxies when looking for your code", () => {
    expect(isApplicationFrame({ className: "com.example.Svc$$SpringCGLIB$$0", method: "x", location: "" }, "")).toBe(false);
    expect(isApplicationFrame({ className: "jdk.proxy2.$Proxy91", method: "x", location: "" }, "")).toBe(false);
  });

  it("explains input without an exception", () => {
    const result = analyzeStackTrace("just some log text", { appPackage: "" });
    expect(!result.ok && result.error).toMatch(/No Java exception/);
  });
});
