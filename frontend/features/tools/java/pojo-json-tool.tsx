"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { pojoToJson, type PojoJsonOptions } from "./pojo-json";

export const POJO_JSON_EXAMPLES: readonly ToolExample<PojoJsonOptions>[] = [
  {
    id: "order",
    label: "Order with nested types",
    input: `public class Order {
    private UUID id;
    private String customerEmail;
    private OrderStatus status;
    private List<OrderLine> lines = new ArrayList<>();
    private BigDecimal total;
    private Instant createdAt;
    private static final long serialVersionUID = 1L;
}

public class OrderLine {
    private String sku;
    private int quantity;
}

public enum OrderStatus { OPEN, PAID, SHIPPED }`,
  },
  {
    id: "jackson",
    label: "Record with Jackson annotations",
    input: `public record CustomerDto(
    @JsonProperty("customer_id") Long id,
    String fullName,
    @JsonIgnore String passwordHash,
    Map<String, Address> addresses,
    Optional<LocalDate> birthDate
) {}

public record Address(String street, String city, String postalCode) {}`,
  },
  {
    id: "snake",
    label: "snake_case naming",
    input: `public class UserProfile {
    private String firstName;
    private String lastName;
    private boolean emailVerified;
    private LocalDateTime lastLoginAt;
}`,
    options: { naming: "snake_case" },
  },
];

const NAMING = [
  { value: "as-declared", label: "As declared (camelCase)" },
  { value: "snake_case", label: "snake_case" },
  { value: "kebab-case", label: "kebab-case" },
] as const;

const DEFAULT_OPTIONS: PojoJsonOptions = { naming: "as-declared" };

export default function PojoJsonTool() {
  return (
    <TextTransformTool
      inputLabel="Java classes or records"
      outputLabel="Example JSON"
      actionLabel="Generate"
      inputPlaceholder="public class Order { private String id; }"
      inputDescription="The first class or record is the root. Include related types to fill in nested objects. Code is read, never executed."
      examples={POJO_JSON_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <SelectOption
          label="Property names"
          value={options.naming}
          options={NAMING}
          onChange={(naming) => setOptions({ ...options, naming })}
        />
      )}
      transform={pojoToJson}
      download={{ filename: "example.json", mimeType: "application/json" }}
    />
  );
}
