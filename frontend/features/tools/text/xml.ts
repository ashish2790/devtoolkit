import type { ToolResult } from "@/components/tool-shell/types";

export type XmlIndent = "2" | "4" | "tab";
export type XmlFormatOptions = { indent: XmlIndent };

export const MAX_XML_DEPTH = 500;

const ELEMENT = 1;
const TEXT = 3;
const CDATA = 4;
const PROCESSING_INSTRUCTION = 7;
const COMMENT = 8;
const DOCUMENT_TYPE = 10;

class DepthError extends Error {}

const escapeText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeAttr = (s: string) => escapeText(s).replace(/"/g, "&quot;");

function attributes(el: Element): string {
  return Array.from(el.attributes, (a) => ` ${a.name}="${escapeAttr(a.value)}"`).join("");
}

/** Serializes without adding whitespace. Used for text-only and mixed content, where whitespace is meaningful. */
function inline(node: Node, depth: number): string {
  if (depth > MAX_XML_DEPTH) throw new DepthError();
  switch (node.nodeType) {
    case ELEMENT: {
      const el = node as Element;
      const children = Array.from(el.childNodes, (c) => inline(c, depth + 1)).join("");
      return children ? `<${el.tagName}${attributes(el)}>${children}</${el.tagName}>` : `<${el.tagName}${attributes(el)}/>`;
    }
    case TEXT:
      return escapeText(node.nodeValue ?? "");
    case CDATA:
      return `<![CDATA[${node.nodeValue ?? ""}]]>`;
    case COMMENT:
      return `<!--${node.nodeValue ?? ""}-->`;
    case PROCESSING_INSTRUCTION: {
      const pi = node as ProcessingInstruction;
      return `<?${pi.target}${pi.data ? ` ${pi.data}` : ""}?>`;
    }
    default:
      return "";
  }
}

function pretty(node: Node, depth: number, unit: string, lines: string[]) {
  if (depth > MAX_XML_DEPTH) throw new DepthError();
  const pad = unit.repeat(depth);

  switch (node.nodeType) {
    case ELEMENT: {
      const el = node as Element;
      const children = Array.from(el.childNodes);
      const meaningful = children.filter((c) => !(c.nodeType === TEXT && !(c.nodeValue ?? "").trim()));
      const open = `<${el.tagName}${attributes(el)}`;

      if (meaningful.length === 0) {
        lines.push(`${pad}${open}/>`);
      } else if (meaningful.some((c) => c.nodeType === TEXT || c.nodeType === CDATA)) {
        lines.push(`${pad}${inline(el, depth)}`);
      } else {
        lines.push(`${pad}${open}>`);
        for (const child of meaningful) pretty(child, depth + 1, unit, lines);
        lines.push(`${pad}</${el.tagName}>`);
      }
      return;
    }
    case PROCESSING_INSTRUCTION:
      if ((node as ProcessingInstruction).target.toLowerCase() === "xml") return; // declaration handled separately
      lines.push(pad + inline(node, depth));
      return;
    case COMMENT:
    case CDATA:
      lines.push(pad + inline(node, depth));
      return;
    case DOCUMENT_TYPE: {
      const dt = node as DocumentType;
      const id = dt.publicId
        ? ` PUBLIC "${dt.publicId}" "${dt.systemId}"`
        : dt.systemId
          ? ` SYSTEM "${dt.systemId}"`
          : "";
      lines.push(`<!DOCTYPE ${dt.name}${id}>`);
      return;
    }
    default:
      return;
  }
}

/** Normalizes Chrome ("line 2 at column 6"), Firefox ("Line Number 2, Column 6") and jsdom ("2:6:") messages. */
export function describeXmlError(raw: string): string {
  const location =
    /line (\d+) at column (\d+)/i.exec(raw) ??
    /Line Number (\d+), Column (\d+)/i.exec(raw) ??
    /(?:^|\s)(\d+):(\d+):/.exec(raw);
  const detail = (
    /column \d+:[ \t]*([^\n]+)/i.exec(raw)?.[1] ??
    /XML Parsing Error:[ \t]*([^\n]+)/i.exec(raw)?.[1] ??
    /\d+:\d+:[ \t]*([^\n]+)/.exec(raw)?.[1] ??
    raw.split("\n").map((s) => s.trim()).find(Boolean) ??
    "the document is not well-formed"
  )
    .trim()
    .slice(0, 200);
  return location
    ? `Invalid XML at line ${location[1]}, column ${location[2]}: ${detail}`
    : `Invalid XML: ${detail}`;
}

export function formatXml(input: string, { indent }: XmlFormatOptions): ToolResult {
  // Entity declarations enable expansion attacks and are rarely needed for formatting.
  if (/<!ENTITY/i.test(input)) {
    return {
      ok: false,
      error: "Documents that declare entities (<!ENTITY>) are not supported, to prevent entity expansion attacks.",
    };
  }

  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(input, "application/xml");
  } catch (e) {
    return { ok: false, error: describeXmlError(e instanceof Error ? e.message : String(e)) };
  }
  const parserError = doc.getElementsByTagName("parsererror")[0];
  if (parserError) return { ok: false, error: describeXmlError(parserError.textContent ?? "") };

  const unit = indent === "tab" ? "\t" : " ".repeat(Number(indent));
  const lines: string[] = [];
  const declaration = /^\s*(<\?xml[\s\S]*?\?>)/.exec(input)?.[1];
  if (declaration) lines.push(declaration);

  try {
    for (const node of Array.from(doc.childNodes)) pretty(node, 0, unit, lines);
  } catch (e) {
    if (e instanceof DepthError || e instanceof RangeError) {
      return { ok: false, error: `XML is nested more than ${MAX_XML_DEPTH} levels deep.` };
    }
    throw e;
  }

  return {
    ok: true,
    output: lines.join("\n"),
    message: `Formatted ${lines.length.toLocaleString("en-US")} ${lines.length === 1 ? "line" : "lines"}.`,
  };
}
