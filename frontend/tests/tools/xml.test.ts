import { describe, expect, it } from "vitest";
import { MAX_XML_DEPTH, describeXmlError, formatXml } from "@/features/tools/text/xml";

const fmt = (input: string, indent: "2" | "4" | "tab" = "2") => formatXml(input, { indent });

function out(result: ReturnType<typeof formatXml>): string {
  if (!result.ok) throw new Error(result.error);
  return result.output;
}

describe("formatXml", () => {
  it("indents nested elements and keeps comments", () => {
    expect(out(fmt('<root><a x="1">t</a><b/><!--note--></root>'))).toBe(
      ['<root>', '  <a x="1">t</a>', "  <b/>", "  <!--note-->", "</root>"].join("\n"),
    );
  });

  it("supports 4 spaces and tabs", () => {
    expect(out(fmt("<r><x/></r>", "4"))).toBe("<r>\n    <x/>\n</r>");
    expect(out(fmt("<r><x/></r>", "tab"))).toBe("<r>\n\t<x/>\n</r>");
  });

  it("keeps the XML declaration", () => {
    expect(out(fmt('<?xml version="1.0" encoding="UTF-8"?><r><x/></r>'))).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n<r>\n  <x/>\n</r>',
    );
  });

  it("re-indents already formatted input without adding blank lines", () => {
    expect(out(fmt("<r>\n\n      <x/>\n   <y/>\n</r>"))).toBe("<r>\n  <x/>\n  <y/>\n</r>");
  });

  it("keeps mixed content and text whitespace intact", () => {
    expect(out(fmt("<doc><p>Hello <b>world</b>!</p></doc>"))).toBe("<doc>\n  <p>Hello <b>world</b>!</p>\n</doc>");
    expect(out(fmt("<r><name>  Ada  </name></r>"))).toBe("<r>\n  <name>  Ada  </name>\n</r>");
  });

  it("preserves namespaces and prefixes", () => {
    expect(out(fmt('<root xmlns="urn:x" xmlns:a="urn:a"><a:item a:id="1"/></root>'))).toBe(
      '<root xmlns="urn:x" xmlns:a="urn:a">\n  <a:item a:id="1"/>\n</root>',
    );
  });

  it("escapes text and attribute values", () => {
    expect(out(fmt('<r a="x &amp; &quot;y&quot;">1 &lt; 2 &amp; 3</r>'))).toBe(
      '<r a="x &amp; &quot;y&quot;">1 &lt; 2 &amp; 3</r>',
    );
  });

  it("keeps CDATA sections", () => {
    expect(out(fmt("<r><![CDATA[<raw & unescaped>]]></r>"))).toBe("<r><![CDATA[<raw & unescaped>]]></r>");
  });

  it("rejects malformed XML", () => {
    const result = fmt("<order>\n  <status>shipped</state>\n</order>");
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/^Invalid XML/);
  });

  it("rejects entity declarations", () => {
    const result = fmt('<!DOCTYPE r [<!ENTITY x "expanded">]><r>&x;</r>');
    expect(!result.ok && result.error).toMatch(/entities/);
  });

  it("rejects documents nested beyond the limit", () => {
    const depth = MAX_XML_DEPTH + 2;
    const result = fmt("<a>".repeat(depth) + "</a>".repeat(depth));
    expect(!result.ok && result.error).toMatch(/nested/);
  });
});

describe("describeXmlError", () => {
  it("reads Chrome messages", () => {
    const chrome =
      "This page contains the following errors:error on line 3 at column 26: Opening and ending tag mismatch: status line 3 and state\nBelow is a rendering of the page up to the first error.";
    expect(describeXmlError(chrome)).toBe(
      "Invalid XML at line 3, column 26: Opening and ending tag mismatch: status line 3 and state",
    );
  });

  it("reads Firefox messages", () => {
    const firefox =
      "XML Parsing Error: mismatched tag. Expected: </status>.\nLocation: about:blank\nLine Number 3, Column 26:\n  <status>shipped</state>";
    expect(describeXmlError(firefox)).toBe("Invalid XML at line 3, column 26: mismatched tag. Expected: </status>.");
  });

  it("reads line:column messages", () => {
    expect(describeXmlError("3:26: unexpected close tag.")).toBe("Invalid XML at line 3, column 26: unexpected close tag.");
  });
});
