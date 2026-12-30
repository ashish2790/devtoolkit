"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { formatJava, type JavaFormatOptions } from "./java-format";

export const JAVA_FORMATTER_EXAMPLES: readonly ToolExample[] = [
  {
    id: "service",
    label: "Spring service (messy)",
    input: `package com.example.orders;
import java.util.List;import org.springframework.stereotype.Service;
@Service public class OrderService{private final OrderRepository repository;
public OrderService(OrderRepository repository){this.repository=repository;}
public List<Order> findOpen(String customerId){return repository.findByCustomerId(customerId).stream().filter(o->o.status()==Status.OPEN).sorted(java.util.Comparator.comparing(Order::createdAt)).toList();}}`,
  },
  {
    id: "record-switch",
    label: "Record with a switch expression",
    input: `public record Shipment(String id,Status status){public String label(){return switch(status){case PENDING->"Waiting";case SHIPPED->"On the way";case DELIVERED->"Delivered";};}}`,
  },
  {
    id: "invalid",
    label: "Invalid Java (missing brace)",
    input: "public class Broken {\n  void run() {\n    System.out.println(\"hi\");\n}",
  },
];

const TAB_WIDTHS = [
  { value: "4", label: "4 spaces" },
  { value: "2", label: "2 spaces" },
] as const;

const PRINT_WIDTHS = [
  { value: "80", label: "80" },
  { value: "100", label: "100" },
  { value: "120", label: "120" },
] as const;

const DEFAULT_OPTIONS: JavaFormatOptions = { tabWidth: "4", printWidth: "100" };

export default function JavaFormatterTool() {
  return (
    <TextTransformTool
      inputLabel="Java source"
      outputLabel="Formatted Java"
      actionLabel="Format"
      inputPlaceholder="public class Example { ... }"
      inputDescription="Uses Prettier's Java plugin. The formatter (about 1 MB) loads the first time you format."
      examples={JAVA_FORMATTER_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <>
          <SelectOption
            label="Indent"
            value={options.tabWidth}
            options={TAB_WIDTHS}
            onChange={(tabWidth) => setOptions({ ...options, tabWidth })}
          />
          <SelectOption
            label="Line width"
            value={options.printWidth}
            options={PRINT_WIDTHS}
            onChange={(printWidth) => setOptions({ ...options, printWidth })}
          />
        </>
      )}
      transform={formatJava}
      download={{ filename: "Formatted.java", mimeType: "text/x-java-source" }}
    />
  );
}
