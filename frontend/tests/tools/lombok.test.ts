import { describe, expect, it } from "vitest";
import { toLombok, type LombokOptions } from "@/features/tools/java/lombok";

const lombok = (input: string, options: Partial<LombokOptions> = {}) =>
  toLombok(input, { preset: "data", builder: false, noArgs: false, allArgs: false, ...options });

function out(result: ReturnType<typeof toLombok>) {
  if (!result.ok) throw new Error(result.error);
  return result;
}

const DTO = `package com.example.orders;

import java.util.ArrayList;
import java.util.List;

public class OrderDto {
    private String id;
    private boolean paid;
    private List<String> tags = new ArrayList<>();

    public OrderDto() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public boolean isPaid() { return paid; }
    public void setPaid(boolean paid) { this.paid = paid; }
    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }

    /** Business logic is kept. */
    public boolean isEmpty() { return tags.isEmpty(); }

    @Override
    public String toString() { return "OrderDto{id=" + id + "}"; }
}`;

describe("toLombok", () => {
  it("replaces boilerplate with @Data and @Builder and keeps other methods", () => {
    const result = out(lombok(DTO, { builder: true }));
    expect(result.output).toContain("package com.example.orders;");
    expect(result.output).toContain("import java.util.List;\nimport lombok.Builder;\nimport lombok.Data;");
    expect(result.output).toContain("@Data\n@Builder\npublic class OrderDto {");
    expect(result.output).toContain("    @Builder.Default\n    private List<String> tags = new ArrayList<>();");
    expect(result.output).toContain("public boolean isEmpty() { return tags.isEmpty(); }");
    expect(result.output).not.toMatch(/getId|setPaid|toString/);
    expect(result.message).toContain("Removed 8 boilerplate members and kept 1 other member.");
  });

  it("uses entity-safe annotations for JPA entities", () => {
    const result = out(
      lombok(
        `@Entity @Table(name = "customers") public class Customer {
           @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
           public Long getId() { return id; }
         }`,
        { preset: "entity" },
      ),
    );
    expect(result.output).toContain('@Entity\n@Table(name = "customers")\n@Getter\n@Setter\n@NoArgsConstructor\npublic class Customer {');
    expect(result.output).toContain("    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;");
    expect(result.output).not.toContain("@Data");
    expect(result.message).toContain("JPA needs a no-args constructor");
  });

  it("drops private final for @Value and skips an impossible no-args constructor", () => {
    const result = out(lombok("public final class Money { private final String currency; }", { preset: "value", noArgs: true }));
    expect(result.output).toContain("@Value\npublic class Money {\n    String currency;\n}");
    expect(result.message).toContain("@NoArgsConstructor was skipped");
  });

  it("adds @AllArgsConstructor when @Builder is combined with @NoArgsConstructor", () => {
    const result = out(lombok("class A { private String x; }", { builder: true, noArgs: true }));
    expect(result.output).toContain("@Builder\n@NoArgsConstructor\n@AllArgsConstructor");
    expect(result.message).toContain("@Builder needs it");
  });

  it("suggests @SuperBuilder for subclasses", () => {
    expect(out(lombok("class B extends A { private String y; }", { builder: true })).message).toContain("@SuperBuilder");
  });

  it("explains that records do not need Lombok", () => {
    const result = lombok("public record Point(int x, int y) {}");
    expect(!result.ok && result.error).toMatch(/is a record/);
  });
});
