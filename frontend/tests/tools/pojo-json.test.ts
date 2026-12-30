import { describe, expect, it } from "vitest";
import { applyNaming, pojoToJson, type NamingStrategy } from "@/features/tools/java/pojo-json";

function json(input: string, naming: NamingStrategy = "as-declared") {
  const result = pojoToJson(input, { naming });
  if (!result.ok) throw new Error(result.error);
  return { value: JSON.parse(result.output), message: result.message ?? "" };
}

describe("pojoToJson", () => {
  it("builds nested objects, enums and collections from declared types", () => {
    const { value } = json(`
      public class Order {
        private UUID id;
        private String customerEmail;
        private OrderStatus status;
        private List<OrderLine> lines = new ArrayList<>();
        private BigDecimal total;
        private Instant createdAt;
        private static final long serialVersionUID = 1L;
        private transient String cache;
      }
      class OrderLine { private String sku; private int quantity; }
      enum OrderStatus { OPEN, PAID }
    `);
    expect(value).toEqual({
      id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      customerEmail: "user@example.com",
      status: "OPEN",
      lines: [{ sku: "string", quantity: 0 }],
      total: 1.5,
      createdAt: "2026-01-15T09:30:00Z",
    });
  });

  it("follows @JsonProperty and @JsonIgnore on records, maps and Optional", () => {
    const { value } = json(`
      public record CustomerDto(
        @JsonProperty("customer_id") Long id,
        String fullName,
        @JsonIgnore String passwordHash,
        Map<String, Address> addresses,
        Optional<LocalDate> birthDate) {}
      public record Address(String city) {}
    `);
    expect(value).toEqual({
      customer_id: 1,
      fullName: "string",
      addresses: { key: { city: "string" } },
      birthDate: "2026-01-15",
    });
  });

  it("applies naming strategies", () => {
    expect(json("class P { private String firstName; private boolean emailVerified; }", "snake_case").value).toEqual({
      first_name: "string",
      email_verified: true,
    });
    expect(applyNaming("userID", "snake_case")).toBe("user_id");
    expect(applyNaming("HTTPServer", "kebab-case")).toBe("http-server");
  });

  it("includes fields inherited from a declared parent class", () => {
    expect(json("class Child extends Base { private String name; } class Base { private Long id; }").value).toEqual({
      id: 1,
      name: "string",
    });
  });

  it("handles arrays, nested generics and byte arrays like Jackson", () => {
    expect(json("class A { private byte[] data; private int[] sizes; private List<List<String>> grid; }").value).toEqual({
      data: "AQID",
      sizes: [0],
      grid: [["string"]],
    });
  });

  it("stops at cycles and reports unknown types", () => {
    const { value, message } = json("class Node { private String value; private Node next; private Money price; }");
    expect(value).toEqual({ value: "string", next: null, price: null });
    expect(message).toContain("set to null: Money");
  });

  it("explains input without a class", () => {
    const result = pojoToJson("int x = 1;", { naming: "as-declared" });
    expect(!result.ok && result.error).toMatch(/No Java class or record/);
  });
});
