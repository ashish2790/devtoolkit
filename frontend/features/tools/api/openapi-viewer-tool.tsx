"use client";

import { TextTransformTool } from "@/components/tool-shell/text-transform-tool";
import { SelectOption } from "@/components/tool-shell/tool-options";
import type { ToolExample } from "@/components/tool-shell/types";
import { viewOpenApi, type OpenApiOptions } from "./openapi";

const ORDERS_YAML = `openapi: 3.0.3
info:
  title: Orders API
  version: 1.4.0
  description: Create and track customer orders.
servers:
  - url: https://api.example.com/v1
security:
  - bearerAuth: []
paths:
  /orders:
    get:
      tags: [Orders]
      summary: List orders
      operationId: listOrders
      parameters:
        - name: status
          in: query
          schema:
            type: string
            enum: [open, shipped, cancelled]
        - $ref: '#/components/parameters/Page'
      responses:
        '200':
          description: A page of orders
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Order'
    post:
      tags: [Orders]
      summary: Create an order
      operationId: createOrder
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/NewOrder'
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Order'
        '400':
          $ref: '#/components/responses/BadRequest'
  /orders/{id}:
    parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
    get:
      tags: [Orders]
      summary: Get an order
      operationId: getOrder
      responses:
        '200':
          description: The order
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Order'
        '404':
          description: Not found
    delete:
      tags: [Orders]
      summary: Cancel an order
      deprecated: true
      responses:
        '204':
          description: Cancelled
  /health:
    get:
      tags: [System]
      summary: Health check
      security: []
      responses:
        '200':
          description: UP
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
  parameters:
    Page:
      name: page
      in: query
      schema:
        type: integer
  responses:
    BadRequest:
      description: Invalid request
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/Problem'
  schemas:
    Order:
      type: object
    NewOrder:
      type: object
    Problem:
      type: object
`;

const SWAGGER_JSON = JSON.stringify(
  {
    swagger: "2.0",
    info: { title: "Legacy Users API", version: "2.1" },
    host: "legacy.example.com",
    basePath: "/api",
    schemes: ["https"],
    securityDefinitions: { apiKey: { type: "apiKey", in: "header", name: "X-API-Key" } },
    paths: {
      "/users": {
        post: {
          summary: "Create a user",
          parameters: [{ name: "user", in: "body", required: true, schema: { $ref: "#/definitions/User" } }],
          responses: { "201": { description: "Created", schema: { $ref: "#/definitions/User" } } },
        },
      },
      "/users/{id}": {
        get: {
          summary: "Get a user",
          parameters: [{ name: "id", in: "path", required: true, type: "string", format: "uuid" }],
          responses: { "200": { description: "OK", schema: { $ref: "#/definitions/User" } } },
        },
      },
    },
    definitions: { User: { type: "object" } },
  },
  null,
  2,
);

export const OPENAPI_EXAMPLES: readonly ToolExample<OpenApiOptions>[] = [
  { id: "openapi3", label: "OpenAPI 3 (YAML)", input: ORDERS_YAML },
  { id: "swagger2", label: "Swagger 2.0 (JSON)", input: SWAGGER_JSON },
];

const DETAIL = [
  { value: "full", label: "Full" },
  { value: "summary", label: "Endpoints only" },
] as const;

const DEFAULT_OPTIONS: OpenApiOptions = { detail: "full" };

export default function OpenApiViewerTool() {
  return (
    <TextTransformTool
      inputLabel="OpenAPI document"
      outputLabel="API overview"
      actionLabel="View"
      inputPlaceholder={"openapi: 3.0.3\ninfo:\n  title: My API\n..."}
      inputDescription="Paste an OpenAPI 3 or Swagger 2.0 document in JSON or YAML. External $ref URLs are listed but never fetched."
      examples={OPENAPI_EXAMPLES}
      defaultOptions={DEFAULT_OPTIONS}
      renderOptions={(options, setOptions) => (
        <SelectOption label="Detail" value={options.detail} options={DETAIL} onChange={(detail) => setOptions({ ...options, detail })} />
      )}
      transform={viewOpenApi}
      maxInputLength={2_000_000}
    />
  );
}
