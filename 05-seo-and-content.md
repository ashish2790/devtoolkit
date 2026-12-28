# 05 — SEO and Content Strategy

## 1. URL strategy
Use stable, readable routes:
- `/tools/json-formatter`
- `/tools/java-stacktrace-analyzer`
- `/tools/spring-properties-converter`
- `/tools/sql-formatter`
- `/tools/api-request-workbench`

Each tool must have a distinct page with server-rendered or prerendered meaningful HTML. A client-only blank shell is not sufficient.

## 2. Required metadata per tool
- Unique title (roughly 50–60 characters where practical).
- Unique meta description (roughly 140–160 characters where practical).
- Canonical URL.
- H1 matching the user task.
- Open Graph metadata.
- Breadcrumbs.
- Index/follow policy.
- Descriptive image alt text.
- Structured data only when it accurately represents visible page content.

## 3. Tool page content structure
1. H1 and concise value proposition.
2. Interactive tool.
3. What it does and when to use it.
4. Step-by-step usage.
5. Example input and output.
6. Common errors and troubleshooting.
7. Privacy/processing explanation.
8. Related tools.
9. Useful FAQs.

Do not create thin pages that differ only by keyword substitution. Add genuinely useful examples and explanations.

## 4. Technical SEO
- XML sitemap generated from the tool registry.
- Robots.txt.
- Canonical URLs.
- Correct 200/301/404 status codes.
- Avoid indexing search result/filter parameter combinations.
- No duplicate pages for slash/non-slash or alternate casing.
- Ensure internal links to every important tool.
- Optimize Core Web Vitals and image sizes.
- Use breadcrumbs and semantic HTML.
- Validate structured data and rendered HTML.

## 5. Content roadmap
Create practical guides:
- JSON validation errors explained.
- Java stack trace troubleshooting.
- Spring Boot configuration profiles.
- SQL formatting and safe query practices.
- cURL for API debugging.
- Microservices correlation IDs and distributed tracing.
- JWT structure and security cautions.

## 6. SEO quality gate
Every published tool page must pass a human review for usefulness, uniqueness, accuracy and search intent. Do not generate mass low-quality pages or keyword-stuffed FAQs.
