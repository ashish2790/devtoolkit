import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { convertSpringConfig, keySegments, parseProperties } from "@/features/tools/spring/spring-config";

const toYaml = (input: string) => convertSpringConfig(input, { direction: "properties-to-yaml", escapeUnicode: true });
const toProps = (input: string, escapeUnicode = true) =>
  convertSpringConfig(input, { direction: "yaml-to-properties", escapeUnicode });

function out(result: ReturnType<typeof convertSpringConfig>) {
  if (!result.ok) throw new Error(result.error);
  return result;
}

/** Parse the way Spring does: SnakeYAML follows YAML 1.1. */
const asSpringReadsIt = (yaml: string) => parse(yaml, { version: "1.1" });

describe("parseProperties", () => {
  it("handles separators, continuations and escapes", () => {
    const entries = parseProperties(
      ["# comment", "! also a comment", "a.b = hello \\", "    world", "c.d:value", "e.f  spaced value", "g.h=line\\nbreak", "i.j=caf\\u00e9", "k\\=ey=v"].join("\n"),
    );
    expect(entries.map((e) => [e.key, e.value])).toEqual([
      ["a.b", "hello world"],
      ["c.d", "value"],
      ["e.f", "spaced value"],
      ["g.h", "line\nbreak"],
      ["i.j", "café"],
      ["k=ey", "v"],
    ]);
  });

  it("splits keys into path segments, keeping bracketed map keys whole", () => {
    expect(keySegments("app.cors.origins[0].host")).toEqual(["app", "cors", "origins", 0, "host"]);
    expect(keySegments("logging.level[org.hibernate.SQL]")).toEqual(["logging", "level", "[org.hibernate.SQL]"]);
  });
});

describe(".properties to YAML", () => {
  it("nests keys, builds lists and keeps values meaning the same in Spring", () => {
    const result = out(
      toYaml(
        [
          "server.port=8080",
          "server.servlet.context-path=/api",
          "app.origins[0]=https://a.example.com",
          "app.origins[1]=https://b.example.com",
          "feature.flag=on",
          "feature.enabled=true",
          "app.name=Orders",
          "app.code=007",
        ].join("\n"),
      ),
    );
    expect(asSpringReadsIt(result.output)).toEqual({
      server: { port: 8080, servlet: { "context-path": "/api" } },
      app: { origins: ["https://a.example.com", "https://b.example.com"], name: "Orders", code: "007" },
      feature: { flag: "on", enabled: true },
    });
    expect(result.output).toMatch(/flag: ["']on["']/);
    expect(result.output.startsWith("server:\n  port: 8080\n")).toBe(true);
  });

  it("keeps bracketed map keys that contain dots", () => {
    const yaml = out(toYaml("logging.level[org.hibernate.SQL]=debug")).output;
    expect(asSpringReadsIt(yaml)).toEqual({ logging: { level: { "[org.hibernate.SQL]": "debug" } } });
  });

  it("uses the last value for duplicate keys and says so", () => {
    const result = out(toYaml("a=1\na=2"));
    expect(asSpringReadsIt(result.output)).toEqual({ a: 2 });
    expect(result.message).toContain("1 key appeared more than once");
  });

  it("converts multi-document files separated by #---", () => {
    const result = out(toYaml("server.port=8080\n#---\nspring.config.activate.on-profile=prod\nserver.port=80"));
    expect(result.output.split("---\n")).toHaveLength(2);
    expect(result.message).toContain("in 2 documents");
  });

  it("explains keys used both as a value and as a parent", () => {
    const result = toYaml("server=main\nserver.port=8080");
    expect(!result.ok && result.error).toMatch(/"server" \(line 1\) is a value, but "server.port" \(line 2\) uses it as a parent/);
  });

  it("explains gaps in list indexes", () => {
    const result = toYaml("x[0]=a\nx[2]=c");
    expect(!result.ok && result.error).toMatch(/item \[2\] but no item \[1\]/);
  });
});

describe("YAML to .properties", () => {
  const yaml = [
    "server:",
    "  port: 8080",
    "app:",
    "  origins:",
    "    - https://a.example.com",
    "  greeting: Grüß Gott",
    "  tags: []",
    "flag: on",
    "key with space: x",
    "\"[org.hibernate.SQL]\": debug",
  ].join("\n");

  it("flattens maps and lists, reading YAML 1.1 like Spring", () => {
    expect(out(toProps(yaml)).output.split("\n")).toEqual([
      "server.port=8080",
      "app.origins[0]=https://a.example.com",
      "app.greeting=Gr\\u00fc\\u00df Gott",
      "app.tags=",
      "flag=true",
      "key\\ with\\ space=x",
      "[org.hibernate.SQL]=debug",
    ]);
  });

  it("can keep non-ASCII characters", () => {
    expect(out(toProps("greeting: Grüß", false)).output).toBe("greeting=Grüß");
  });

  it("escapes line breaks and backslashes in values", () => {
    expect(out(toProps('text: "a\\nb"\npath: C:\\temp')).output).toBe("text=a\\nb\npath=C:\\\\temp");
  });

  it("separates multiple documents with #---", () => {
    expect(out(toProps("a: 1\n---\nb: 2")).output).toBe("a=1\n#---\nb=2");
  });

  it("rejects invalid YAML and non-map documents", () => {
    expect(toProps("a: [1, 2").ok).toBe(false);
    expect(!toProps("- just\n- a list").ok).toBe(true);
  });

  it("round-trips with the properties converter", () => {
    const props = ["server.port=8080", "app.origins[0]=https://a.example.com", "feature.flag=on"].join("\n");
    expect(out(toProps(out(toYaml(props)).output)).output).toBe(props);
  });
});
