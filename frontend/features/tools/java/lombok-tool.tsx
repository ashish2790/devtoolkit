"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { CheckboxOption, SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { toLombok, type LombokOptions } from "./lombok";

export const LOMBOK_EXAMPLES: readonly ToolExample<LombokOptions>[] = [
  {
    id: "dto",
    label: "Verbose DTO",
    input: `package com.example.orders;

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

    // Business logic is kept
    public boolean isEmpty() { return tags.isEmpty(); }

    @Override
    public String toString() { return "OrderDto{id=" + id + "}"; }
}`,
    options: { preset: "data", builder: true },
  },
  {
    id: "entity",
    label: "JPA entity",
    input: `@Entity
@Table(name = "customers")
public class Customer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @OneToMany(mappedBy = "customer", fetch = FetchType.LAZY)
    private List<Order> orders = new ArrayList<>();

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
}`,
    options: { preset: "entity", builder: false },
  },
];

const PRESETS = [
  { value: "data", label: "@Data (mutable DTO)" },
  { value: "value", label: "@Value (immutable)" },
  { value: "getter-setter", label: "@Getter + @Setter" },
  { value: "entity", label: "JPA entity (safe)" },
] as const;

const DEFAULT_OPTIONS: LombokOptions = { preset: "data", builder: false, noArgs: false, allArgs: false };

const REFERENCE: [string, string, string][] = [
  ["@Getter / @Setter", "Accessors for fields (is… for boolean).", "Put on the class or on single fields."],
  ["@ToString", "toString() with field values.", "Exclude lazy JPA relations and secrets."],
  ["@EqualsAndHashCode", "equals() and hashCode() from fields.", "Avoid on JPA entities; use the ID or a business key."],
  ["@NoArgsConstructor", "Constructor without parameters.", "Required by JPA and many serializers."],
  ["@AllArgsConstructor", "Constructor with every field.", "Parameter order follows field order."],
  ["@RequiredArgsConstructor", "Constructor for final and @NonNull fields.", "Ideal for Spring constructor injection."],
  ["@Data", "@Getter, @Setter, @ToString, @EqualsAndHashCode, @RequiredArgsConstructor.", "Convenient for DTOs; not for entities."],
  ["@Value", "Immutable class: private final fields, getters, all-args constructor.", "Records are often a better choice on Java 17+."],
  ["@Builder", "Fluent builder: Order.builder().id(…).build().", "Field initializers need @Builder.Default."],
  ["@SuperBuilder", "Builder that includes fields from parent classes.", "Use on every class in the hierarchy."],
  ["@With", "Copy with one field changed: order.withStatus(PAID).", "Works well with @Value."],
  ["@Slf4j", "private static final Logger log.", "Needs SLF4J on the classpath."],
];

export default function LombokTool() {
  return (
    <div className="grid gap-8">
      <TextTransformTool
        inputLabel="Java class"
        outputLabel="Lombok class"
        actionLabel="Generate"
        inputPlaceholder="public class Order { private String id; public String getId() { ... } }"
        inputDescription="Getters, setters, constructors, equals, hashCode and toString are removed; other methods are kept."
        examples={LOMBOK_EXAMPLES}
        defaultOptions={DEFAULT_OPTIONS}
        renderOptions={(options, setOptions) => (
          <>
            <SelectOption
              label="Style"
              value={options.preset}
              options={PRESETS}
              onChange={(preset) => setOptions({ ...options, preset })}
            />
            <CheckboxOption
              label="@Builder"
              checked={options.builder}
              onChange={(builder) => setOptions({ ...options, builder })}
            />
            <CheckboxOption
              label="@NoArgsConstructor"
              checked={options.noArgs}
              onChange={(noArgs) => setOptions({ ...options, noArgs })}
            />
            <CheckboxOption
              label="@AllArgsConstructor"
              checked={options.allArgs}
              onChange={(allArgs) => setOptions({ ...options, allArgs })}
            />
          </>
        )}
        transform={toLombok}
        download={{ filename: "LombokClass.java", mimeType: "text/x-java-source" }}
      />

      <section aria-labelledby="lombok-reference-heading" className="grid gap-3">
        <h2 id="lombok-reference-heading" className="text-lg font-semibold tracking-tight">
          Lombok annotation reference
        </h2>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Annotation</th>
                <th scope="col" className="px-3 py-2 font-medium">Generates</th>
                <th scope="col" className="px-3 py-2 font-medium">Watch out</th>
              </tr>
            </thead>
            <tbody>
              {REFERENCE.map(([name, generates, note]) => (
                <tr key={name} className="border-t align-top">
                  <th scope="row" className="px-3 py-2 font-mono font-medium whitespace-nowrap">{name}</th>
                  <td className="px-3 py-2">{generates}</td>
                  <td className="px-3 py-2 text-muted-foreground">{note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
