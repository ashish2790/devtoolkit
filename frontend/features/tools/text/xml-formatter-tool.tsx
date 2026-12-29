"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { formatXml, type XmlFormatOptions, type XmlIndent } from "./xml";

export const XML_FORMATTER_EXAMPLES: readonly ToolExample[] = [
  {
    id: "soap",
    label: "SOAP request",
    input:
      '<?xml version="1.0" encoding="UTF-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><GetOrder xmlns="urn:orders"><OrderId>A-1001</OrderId><IncludeItems>true</IncludeItems></GetOrder></soap:Body></soap:Envelope>',
  },
  {
    id: "pom",
    label: "Maven dependency",
    input:
      "<dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-web</artifactId><!-- version managed by the parent --></dependency>",
  },
  {
    id: "invalid",
    label: "Invalid XML (mismatched tag)",
    input: "<order>\n  <id>A-1001</id>\n  <status>shipped</state>\n</order>",
  },
];

const INDENTS = [
  { value: "2", label: "2 spaces" },
  { value: "4", label: "4 spaces" },
  { value: "tab", label: "Tab" },
] as const satisfies readonly { value: XmlIndent; label: string }[];

const DEFAULT_OPTIONS: XmlFormatOptions = { indent: "2" };

export default function XmlFormatterTool() {
  return (
    <TextTransformTool
      inputLabel="XML input"
      outputLabel="Formatted XML"
      actionLabel="Format"
      inputPlaceholder="<root><item>value</item></root>"
      examples={XML_FORMATTER_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <SelectOption
          label="Indent"
          value={options.indent}
          options={INDENTS}
          onChange={(indent) => setOptions({ ...options, indent })}
        />
      )}
      transform={formatXml}
      download={{ filename: "formatted.xml", mimeType: "application/xml" }}
    />
  );
}
