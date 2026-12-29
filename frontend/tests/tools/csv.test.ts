import { describe, expect, it } from "vitest";
import { csvToJson, jsonToCsv, type CsvToJsonOptions, type JsonToCsvOptions } from "@/features/tools/json/csv";

const toCsv = (input: string, options: Partial<JsonToCsvOptions> = {}) =>
  jsonToCsv(input, { delimiter: ",", flatten: true, escapeFormulas: true, ...options });

const toJson = (input: string, options: Partial<CsvToJsonOptions> = {}) =>
  csvToJson(input, { delimiter: "auto", header: true, dynamicTyping: true, ...options });

function csv(result: ReturnType<typeof jsonToCsv>): string {
  if (!result.ok) throw new Error(result.error);
  return result.output;
}

function json(result: ReturnType<typeof csvToJson>): unknown {
  if (!result.ok) throw new Error(result.error);
  return JSON.parse(result.output);
}

describe("jsonToCsv", () => {
  it("builds a header from the union of keys in first-seen order", () => {
    const result = toCsv('[{"id":1,"name":"Ada"},{"id":2,"name":"Grace","email":"g@x.io"}]');
    expect(csv(result)).toBe("id,name,email\r\n1,Ada,\r\n2,Grace,g@x.io");
    expect(result.ok && result.message).toBe("Converted 2 rows and 3 columns.");
  });

  it("flattens nested objects to dot paths and keeps arrays as JSON", () => {
    const out = csv(toCsv('[{"user":{"name":"Ada","address":{"city":"London"}},"tags":["a","b"]}]'));
    expect(out.split("\r\n")[0]).toBe("user.name,user.address.city,tags");
    expect(out.split("\r\n")[1]).toBe('Ada,London,"[""a"",""b""]"');
  });

  it("keeps nested objects as JSON cells when flattening is off", () => {
    const out = csv(toCsv('[{"user":{"name":"Ada"}}]', { flatten: false }));
    expect(out).toBe('user\r\n"{""name"":""Ada""}"');
  });

  it("converts a single object and arrays of primitives", () => {
    expect(csv(toCsv('{"a":1,"b":2}'))).toBe("a,b\r\n1,2");
    expect(csv(toCsv('[1,"x",null]'))).toBe("value\r\n1\r\nx\r\n");
  });

  it("quotes delimiters, quotes and line breaks", () => {
    const out = csv(toCsv('[{"note":"He said \\"hi\\", then left","multi":"a\\nb"}]'));
    expect(out).toBe('note,multi\r\n"He said ""hi"", then left","a\nb"');
  });

  it("escapes spreadsheet formulas by default without touching numbers", () => {
    const escaped = csv(toCsv('[{"cell":"=HYPERLINK(\\"http://evil\\")","n":-5}]'));
    expect(escaped).toContain("'=HYPERLINK");
    expect(escaped.endsWith(",-5")).toBe(true);

    const raw = csv(toCsv('[{"cell":"=SUM(A1:A2)"}]', { escapeFormulas: false }));
    expect(raw).toBe("cell\r\n=SUM(A1:A2)");
  });

  it("supports semicolon and tab delimiters", () => {
    expect(csv(toCsv('[{"a":1,"b":2}]', { delimiter: ";" }))).toBe("a;b\r\n1;2");
    expect(csv(toCsv('[{"a":1,"b":2}]', { delimiter: "\t" }))).toBe("a\tb\r\n1\t2");
  });

  it('keeps a "__proto__" key as a normal column', () => {
    expect(csv(toCsv('[{"__proto__":"x","a":1}]'))).toBe("__proto__,a\r\nx,1");
    expect(({} as Record<string, unknown>).x).toBeUndefined();
  });

  it("explains empty arrays and invalid JSON", () => {
    const empty = toCsv("[]");
    expect(!empty.ok && empty.error).toMatch(/empty/);
    const invalid = toCsv("[{");
    expect(!invalid.ok && invalid.error).toMatch(/^Invalid JSON/);
  });
});

describe("csvToJson", () => {
  it("uses the header row and converts numbers and booleans", () => {
    expect(json(toJson("id,name,active\n1,Ada,true\n2,Grace,false"))).toEqual([
      { id: 1, name: "Ada", active: true },
      { id: 2, name: "Grace", active: false },
    ]);
  });

  it("keeps everything as strings when typing is off", () => {
    expect(json(toJson("id,name\n1,Ada", { dynamicTyping: false }))).toEqual([{ id: "1", name: "Ada" }]);
  });

  it("returns arrays of rows without a header", () => {
    expect(json(toJson("id,name\n1,Ada", { header: false }))).toEqual([
      ["id", "name"],
      [1, "Ada"],
    ]);
  });

  it("detects semicolon delimiters and keeps decimal commas as text", () => {
    expect(json(toJson("product;price\nKeyboard;49,90"))).toEqual([{ product: "Keyboard", price: "49,90" }]);
  });

  it("handles quoted fields with delimiters and line breaks", () => {
    expect(json(toJson('name,note\nAda,"likes, commas"\nGrace,"multi\nline"'))).toEqual([
      { name: "Ada", note: "likes, commas" },
      { name: "Grace", note: "multi\nline" },
    ]);
  });

  it("trims header names and skips blank lines", () => {
    expect(json(toJson(" id , name \n1,Ada\n\n   \n2,Grace\n"))).toEqual([
      { id: 1, name: "Ada" },
      { id: 2, name: "Grace" },
    ]);
  });

  it("rejects unclosed quotes", () => {
    const result = toJson('a,b\n1,"oops');
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/unclosed quote/);
  });

  it("converts rows with the wrong field count but warns about them", () => {
    const result = toJson("a,b\n1,2,3\n4\n5,6");
    expect(result.ok).toBe(true);
    expect(result.ok && result.message).toBe(
      "Converted 3 rows. 2 rows had a different number of fields than the header.",
    );
  });

  it("explains header-only input", () => {
    const result = toJson("a,b");
    expect(!result.ok && result.error).toMatch(/Only a header row/);
  });

  it("round-trips with jsonToCsv", () => {
    const original = [
      { id: 1, name: "Ada, Countess", note: 'Said "hi"' },
      { id: 2, name: "Grace", note: "multi\nline" },
    ];
    const back = json(toJson(csv(toCsv(JSON.stringify(original)))));
    expect(back).toEqual(original);
  });
});
