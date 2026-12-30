import { describe, expect, it } from "vitest";
import {
  annotationStringValue,
  parseField,
  parseJavaTypes,
  parseTypeExpression,
  splitTopLevel,
  stripComments,
} from "@/features/tools/java/java-source";

describe("stripComments", () => {
  it("removes comments, keeps string contents and preserves offsets", () => {
    const src = 'String u = "http://x/*y*/"; // trailing\n/* block\n comment */ int a;';
    const out = stripComments(src);
    expect(out).toHaveLength(src.length);
    expect(out).toContain('"http://x/*y*/"');
    expect(out).not.toContain("trailing");
    expect(out).not.toContain("block");
    expect(out.split("\n")).toHaveLength(src.split("\n").length);
  });
});

describe("parseField", () => {
  it("reads annotations, modifiers, generic types and initializers", () => {
    expect(parseField('@JsonProperty("ids") private final Map<String, List<Long>> ids = new HashMap<>()')).toEqual([
      {
        name: "ids",
        type: "Map<String, List<Long>>",
        modifiers: ["private", "final"],
        annotations: ['@JsonProperty("ids")'],
        initializer: "new HashMap<>()",
      },
    ]);
  });

  it("splits multiple declarators and rejects non-fields", () => {
    expect(parseField("private int x, y")?.map((f) => f.name)).toEqual(["x", "y"]);
    expect(parseField("void run()")).toBeNull();
    expect(parseField("return value")).toBeNull();
  });
});

describe("parseJavaTypes", () => {
  const source = `
    package com.example;
    @Entity
    public class Order extends BaseEntity implements Serializable {
      private static final long serialVersionUID = 1L;
      @Id private Long id;
      private int[] sizes = {1, 2, 3};
      private Runnable task = () -> { System.out.println("x"); };
      // private String commentedOut;
      public Long getId() { if (id == null) { return 0L; } return id; }
      public static class Line { private String sku; }
    }
    public record Money(BigDecimal amount, @NotNull String currency) {}
    enum Color { RED("r"), GREEN("g") { @Override String code() { return "G"; } }; Color(String c) {} }
  `;
  const types = parseJavaTypes(source);
  const byName = new Map(types.map((t) => [t.name, t]));

  it("finds classes, nested classes, records and enums", () => {
    expect(types.map((t) => [t.kind, t.name, t.topLevel])).toEqual([
      ["class", "Order", true],
      ["class", "Line", false],
      ["record", "Money", true],
      ["enum", "Color", true],
    ]);
  });

  it("reads class annotations, superclass and fields, skipping methods and comments", () => {
    const order = byName.get("Order")!;
    expect(order.annotations).toEqual(["@Entity"]);
    expect(order.extendsName).toBe("BaseEntity");
    expect(order.fields.map((f) => f.name)).toEqual(["serialVersionUID", "id", "sizes", "task"]);
    expect(order.members.filter((m) => m.kind === "block")).toHaveLength(2);
  });

  it("reads record components and enum constants", () => {
    expect(byName.get("Money")!.fields.map((f) => [f.type, f.name])).toEqual([
      ["BigDecimal", "amount"],
      ["String", "currency"],
    ]);
    expect(byName.get("Color")!.enumConstants).toEqual(["RED", "GREEN"]);
  });
});

describe("type expressions", () => {
  it("parses generics, wildcards, arrays and varargs", () => {
    expect(parseTypeExpression("java.util.Map<String, List<? extends Item>>[]")).toEqual({
      name: "Map",
      args: [
        { name: "String", args: [], array: 0 },
        { name: "List", args: [{ name: "Item", args: [], array: 0 }], array: 0 },
      ],
      array: 1,
    });
    expect(parseTypeExpression("String...")).toEqual({ name: "String", args: [], array: 1 });
    expect(parseTypeExpression("@NonNull Long")).toEqual({ name: "Long", args: [], array: 0 });
  });

  it("splits on top-level separators only", () => {
    expect(splitTopLevel("Map<A, B> m, String s", ",")).toEqual(["Map<A, B> m", "String s"]);
  });

  it("reads annotation string values", () => {
    expect(annotationStringValue('@JsonProperty("user_id")')).toBe("user_id");
    expect(annotationStringValue('@JsonProperty(value = "x", required = true)')).toBe("x");
  });
});
