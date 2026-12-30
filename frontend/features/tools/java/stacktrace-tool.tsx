"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { TextOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { analyzeStackTrace, type StackTraceOptions } from "./stacktrace";

export const STACKTRACE_EXAMPLES: readonly ToolExample<StackTraceOptions>[] = [
  {
    id: "startup",
    label: "Spring Boot startup failure (database down)",
    input: `org.springframework.beans.factory.UnsatisfiedDependencyException: Error creating bean with name 'orderController': Unsatisfied dependency expressed through constructor parameter 0
\tat org.springframework.beans.factory.support.ConstructorResolver.createArgumentArray(ConstructorResolver.java:804)
\tat org.springframework.boot.SpringApplication.run(SpringApplication.java:335)
\tat com.example.orders.OrdersApplication.main(OrdersApplication.java:10)
Caused by: org.springframework.beans.factory.BeanCreationException: Error creating bean with name 'dataSource': Failed to instantiate [com.zaxxer.hikari.HikariDataSource]
\tat org.springframework.beans.factory.support.ConstructorResolver.instantiate(ConstructorResolver.java:657)
\t... 21 common frames omitted
Caused by: java.net.ConnectException: Connection refused
\tat java.base/sun.nio.ch.Net.pollConnect(Native Method)
\tat org.postgresql.core.PGStream.<init>(PGStream.java:98)
\tat com.zaxxer.hikari.pool.HikariPool.checkFailFast(HikariPool.java:562)
\t... 35 common frames omitted`,
  },
  {
    id: "npe",
    label: "NullPointerException with a helpful message",
    input: `java.lang.NullPointerException: Cannot invoke "com.example.orders.Customer.getEmail()" because "customer" is null
\tat com.example.orders.OrderService.notifyCustomer(OrderService.java:58)
\tat com.example.orders.OrderService.place(OrderService.java:31)
\tat com.example.orders.OrderController.create(OrderController.java:24)
\tat java.base/jdk.internal.reflect.DirectMethodHandleAccessor.invoke(DirectMethodHandleAccessor.java:103)
\tat org.springframework.web.servlet.FrameworkServlet.service(FrameworkServlet.java:885)`,
  },
  {
    id: "lazy",
    label: "Hibernate LazyInitializationException",
    input: `org.hibernate.LazyInitializationException: failed to lazily initialize a collection of role: com.example.orders.Customer.orders: could not initialize proxy - no Session
\tat org.hibernate.collection.spi.AbstractPersistentCollection.throwLazyInitializationException(AbstractPersistentCollection.java:635)
\tat org.hibernate.collection.spi.PersistentBag.iterator(PersistentBag.java:369)
\tat com.example.orders.CustomerMapper.toDto(CustomerMapper.java:19)
\tat com.example.orders.CustomerController.get(CustomerController.java:33)`,
  },
];

const DEFAULT_OPTIONS: StackTraceOptions = { appPackage: "" };

export default function StackTraceTool() {
  return (
    <TextTransformTool
      inputLabel="Stack trace"
      outputLabel="Analysis"
      actionLabel="Analyze"
      inputPlaceholder={"java.lang.IllegalStateException: ...\n\tat com.example..."}
      inputDescription="Paste the whole trace, including every 'Caused by:' section. Logs often contain tokens or personal data; remove them first."
      examples={STACKTRACE_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <TextOption
          label="Your package"
          value={options.appPackage}
          placeholder="com.example"
          onChange={(appPackage) => setOptions({ ...options, appPackage })}
        />
      )}
      transform={analyzeStackTrace}
    />
  );
}
