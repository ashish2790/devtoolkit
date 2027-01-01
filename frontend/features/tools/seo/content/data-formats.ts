import type { ToolContent } from "../types";

export const DATA_FORMAT_CONTENT: Record<string, ToolContent> = {
  "json-formatter": {
    seoTitle: "JSON Formatter and Beautifier Online",
    about: [
      "Paste compact or messy JSON and get it back indented and easy to read. Choose 2 spaces, 4 spaces or tabs, and optionally sort object keys so two payloads can be compared line by line.",
      "It is useful when you are reading an API response, a log line or a Spring Boot config that arrived on a single line. If the JSON is invalid, the tool points to the line and column of the first problem instead of returning nothing.",
    ],
    steps: [
      "Paste your JSON into the input box, or pick a sample from Load example.",
      "Choose an indent size and whether to sort keys.",
      "Select Format. The result appears in the output box.",
      "Select Copy or Download to take the formatted JSON with you.",
    ],
    example: {
      input: '{"id":1,"tags":["a","b"]}',
      output: '{\n  "id": 1,\n  "tags": [\n    "a",\n    "b"\n  ]\n}',
      note: "Formatted with 2 spaces and key sorting off.",
    },
    troubleshooting: [
      {
        problem: "The error mentions an unexpected token near a line and column.",
        fix: "Look just before that position. The usual causes are a missing comma between two properties, a trailing comma after the last item, or a missing closing bracket.",
      },
      {
        problem: "Single-quoted strings or unquoted keys are rejected.",
        fix: "JSON requires double quotes around every string and key. JavaScript object literals and Python dictionaries are not valid JSON.",
      },
      {
        problem: "A very large number changed after formatting.",
        fix: "Numbers beyond 2^53 lose precision in JavaScript. The tool warns when this happens. Keep large identifiers as strings.",
      },
    ],
    faqs: [
      {
        question: "Is my JSON uploaded anywhere?",
        answer: "No. Formatting runs in your browser, and nothing you paste is sent to a server.",
      },
      {
        question: "Does sorting keys change the meaning of my JSON?",
        answer: "No. JSON objects are unordered, so sorted keys are equivalent. Arrays keep their original order.",
      },
    ],
  },

  "json-validator": {
    seoTitle: "JSON Validator with Error Locations",
    about: [
      "Check whether a piece of JSON is valid and find out exactly where it breaks. The result gives the line and column of the first error, so you do not have to hunt through a long payload.",
      "Use it before committing a config file, when an API client rejects a request body, or when you need to confirm that a hand-edited file is still well-formed.",
    ],
    steps: [
      "Paste the JSON you want to check.",
      "Select Validate.",
      "If it is valid, the tool confirms it. If not, read the message and jump to the reported line and column.",
      "Fix the problem in your editor and validate again.",
    ],
    troubleshooting: [
      {
        problem: "Comments are reported as errors.",
        fix: "Standard JSON has no comments. Remove // and /* */ comments, or use a format such as YAML if you need them.",
      },
      {
        problem: "The error points at the end of the input.",
        fix: "The document is usually incomplete. Check that every opening brace and bracket has a matching closing one.",
      },
      {
        problem: "Valid-looking text from a log is rejected.",
        fix: "Log lines often wrap JSON in a prefix or suffix. Paste only the JSON part, starting at the first { or [.",
      },
    ],
    faqs: [
      {
        question: "What counts as valid JSON here?",
        answer: "Strict JSON as defined by RFC 8259: double-quoted strings and keys, no trailing commas and no comments.",
      },
      {
        question: "Does it validate against a JSON Schema?",
        answer: "No. It checks syntax only, not whether the fields match a particular schema.",
      },
    ],
  },

  "json-minifier": {
    seoTitle: "JSON Minifier: Remove Whitespace",
    about: [
      "Strip indentation and line breaks from JSON to make it as small as possible without changing its data. The output is a single line that is ready to embed in a request, a query string or a configuration value.",
      "Minifying is safe for JSON because whitespace between tokens has no meaning. Whitespace inside strings is left untouched.",
    ],
    steps: [
      "Paste formatted JSON into the input box.",
      "Select Minify.",
      "Copy the one-line result, or download it as a file.",
    ],
    example: {
      input: '{\n  "id": 1,\n  "tags": [\n    "a",\n    "b"\n  ]\n}',
      output: '{"id":1,"tags":["a","b"]}',
    },
    troubleshooting: [
      {
        problem: "The tool reports invalid JSON.",
        fix: "Minifying needs valid input. Run the JSON through the validator to find the error location first.",
      },
      {
        problem: "The minified output is not much smaller.",
        fix: "Compact input has little whitespace to remove. For large savings, enable gzip or Brotli on your server as well.",
      },
    ],
    faqs: [
      {
        question: "Does minifying change my data?",
        answer: "No. It removes only whitespace between tokens. Keys, values and their order stay the same.",
      },
      {
        question: "Can I get the original formatting back?",
        answer: "Use the JSON formatter to re-indent the minified text. Your original indentation style is not stored.",
      },
    ],
  },

  "json-to-csv": {
    seoTitle: "JSON to CSV Converter for Spreadsheets",
    about: [
      "Convert an array of JSON objects into CSV with a header row. Each object becomes a row, and the keys become the columns, so the result opens directly in Excel, Google Sheets or a database import tool.",
      "It helps when you have exported data from an API and a colleague needs it in a spreadsheet, or when you want to load JSON records into a tool that only accepts CSV.",
    ],
    steps: [
      "Paste a JSON array of objects, for example [{\"id\":1,\"name\":\"Ada\"}].",
      "Choose the delimiter and whether nested objects are flattened into columns. Formula escaping is on by default, so cells that start with = + - or @ are not run as formulas when the file opens in a spreadsheet.",
      "Select Convert.",
      "Copy the CSV or download it as a .csv file.",
    ],
    troubleshooting: [
      {
        problem: "The tool says the JSON array is empty.",
        fix: "There are no rows to write. Add at least one object. A single object, without the surrounding brackets, is converted to one row.",
      },
      {
        problem: "Accented characters look wrong in Excel.",
        fix: "Excel sometimes assumes a legacy encoding. Import the file with UTF-8 selected (Data, then From Text/CSV) instead of double-clicking it.",
      },
      {
        problem: "Columns are missing for some rows.",
        fix: "Objects with different keys produce the union of all keys. Rows without a key get an empty cell.",
      },
    ],
    faqs: [
      {
        question: "What happens to nested objects and arrays?",
        answer: "With flattening on, nested objects become dotted column names. Values that cannot be flattened are written as JSON text in the cell.",
      },
      {
        question: "Is there a size limit?",
        answer: "The input is capped at about 1 million characters so the page stays responsive. Split larger files before converting.",
      },
      {
        question: "What does the formula option do?",
        answer: "Cells that start with =, +, - or @ can be run as formulas when the CSV is opened in a spreadsheet. With the option on, these cells are prefixed so they stay plain text.",
      },
    ],
  },

  "csv-to-json": {
    seoTitle: "CSV to JSON Converter with Custom Delimiters",
    about: [
      "Turn CSV rows into a JSON array of objects. The first row supplies the property names, quoted fields with commas or line breaks are handled, and the delimiter can be detected or set by hand.",
      "Use it to seed a test database, build a fixture for a unit test, or feed spreadsheet data into an API that expects JSON.",
    ],
    steps: [
      "Paste your CSV, or pick a sample from Load example.",
      "Leave the delimiter on Detect, or choose comma, semicolon, tab or pipe.",
      "Decide whether the first row is a header and whether numbers and booleans should be converted.",
      "Select Convert and copy the JSON.",
    ],
    troubleshooting: [
      {
        problem: "Everything ends up in one column.",
        fix: "The delimiter was probably guessed wrong. European Excel exports use semicolons, so select Semicolon explicitly.",
      },
      {
        problem: "Numbers such as 49,90 stay as text.",
        fix: "Only values with a dot decimal separator convert to numbers. Values with a decimal comma stay as strings, so convert them in your own code.",
      },
      {
        problem: "Leading zeros disappeared from an ID.",
        fix: "Turn off Convert numbers and booleans so values like 007 stay as text.",
      },
    ],
    faqs: [
      {
        question: "Can I convert CSV without a header row?",
        answer: "Yes. Turn off First row is a header and each row becomes an array of values instead of an object.",
      },
      {
        question: "Does my CSV leave my computer?",
        answer: "No. Parsing happens in your browser, so data such as customer exports stays on your machine.",
      },
    ],
  },

  "xml-formatter": {
    seoTitle: "XML Formatter and Pretty Printer",
    about: [
      "Indent an XML document so nested elements, attributes and namespaces are easy to follow. It works for SOAP messages, Maven POM files, Spring XML configuration and API responses that arrive on a single line.",
      "Formatting is a reading aid. It does not validate your document against an XSD or DTD.",
    ],
    steps: [
      "Paste your XML into the input box.",
      "Select Format.",
      "Read the indented result, then copy or download it.",
    ],
    troubleshooting: [
      {
        problem: "The tool reports that the XML is not well-formed.",
        fix: "Check that every opening tag has a matching closing tag, attribute values are quoted, special characters such as & are escaped as &amp;, and the document has a single root element.",
      },
      {
        problem: "The tool refuses a document that declares entities.",
        fix: "Documents with <!ENTITY> declarations are rejected on purpose, to prevent entity expansion attacks. Remove the declarations before formatting.",
      },
      {
        problem: "An element with text stays on one line.",
        fix: "Elements that contain text are kept on a single line so the whitespace inside them is not changed. Only elements that contain other elements are indented.",
      },
    ],
    faqs: [
      {
        question: "Does it support namespaces and CDATA?",
        answer: "Yes. Prefixed names, attributes and CDATA sections are kept as written.",
      },
      {
        question: "Can I choose the indentation?",
        answer: "Yes. Pick 2 spaces, 4 spaces or a tab.",
      },
      {
        question: "Is my XML sent to a server?",
        answer: "No. The document is formatted in your browser.",
      },
    ],
  },

  "yaml-json": {
    seoTitle: "YAML to JSON and JSON to YAML Converter",
    about: [
      "Convert between YAML and JSON in either direction. It is handy for Kubernetes manifests, GitHub Actions and other CI files, OpenAPI documents and Spring configuration.",
      "A YAML file with several documents separated by --- becomes a JSON array with one item per document.",
    ],
    steps: [
      "Choose the direction: YAML to JSON or JSON to YAML.",
      "Paste your input, or pick a sample from Load example.",
      "Select Convert.",
      "Use Swap to feed the result back in and convert it the other way.",
    ],
    troubleshooting: [
      {
        problem: "The error says the YAML is invalid.",
        fix: "YAML indentation must use spaces, not tabs, and items at the same level must line up. The message names the first problem it found.",
      },
      {
        problem: "A version such as 1.10 came out as 1.1.",
        fix: "Unquoted values that look like numbers are read as numbers. Quote the value, for example \"1.10\", to keep it as text.",
      },
      {
        problem: "Comments disappeared in the JSON.",
        fix: "JSON has no comments, so they cannot be carried across. Keep the YAML as the source of truth.",
      },
    ],
    faqs: [
      {
        question: "Can YAML anchors and aliases be converted?",
        answer: "Yes. Aliases are expanded in the JSON output. The tool limits alias expansion to protect your browser from malicious files.",
      },
      {
        question: "Does the YAML parser run custom tags or code?",
        answer: "No. It builds plain data only, and custom tags never execute anything.",
      },
    ],
  },

  base64: {
    seoTitle: "Base64 Encoder and Decoder Online",
    about: [
      "Encode text to Base64 or decode Base64 back to readable text. UTF-8 is handled correctly, so accented characters and emoji survive a round trip, and a URL-safe option produces the - and _ alphabet used in JWTs.",
      "Typical uses are reading a Basic authentication header, inspecting a value stored in a Kubernetes secret, or preparing a small payload for a config file.",
    ],
    steps: [
      "Choose Encode or Decode.",
      "Paste your text or Base64 string.",
      "For encoding, tick URL-safe if the result will appear in a URL or token.",
      "Select Convert and copy the result.",
    ],
    example: {
      input: "Hello, world",
      output: "SGVsbG8sIHdvcmxk",
      note: "Encode mode, URL-safe off.",
    },
    troubleshooting: [
      {
        problem: "Decoding fails with an invalid character message.",
        fix: "Remove the data: prefix, quotes and any whitespace around the string. If it uses - and _ instead of + and /, it is URL-safe Base64.",
      },
      {
        problem: "Decoded text shows strange symbols.",
        fix: "The data is probably binary, such as an image or a compressed file, and not text. This tool decodes text only.",
      },
    ],
    privacy: "Values such as Basic authentication credentials and secrets are decoded locally. Avoid pasting production secrets into any tool you do not trust.",
    faqs: [
      {
        question: "Is Base64 a form of encryption?",
        answer: "No. Anyone can decode it. Never rely on Base64 to hide passwords or tokens.",
      },
      {
        question: "What is URL-safe Base64?",
        answer: "A variant that uses - and _ instead of + and /, and usually drops the = padding, so the value can sit in a URL or a JWT without escaping.",
      },
    ],
  },

  "url-encoder": {
    seoTitle: "URL Encoder and Decoder (Percent Encoding)",
    about: [
      "Percent-encode text so it is safe inside a URL, or decode an encoded URL back to readable text. You can encode a single query value or path segment, or a whole URL while keeping characters such as : / ? # & and =.",
      "Use it when building query strings by hand, debugging a redirect URL, or reading a link copied from a log.",
    ],
    steps: [
      "Choose Encode or Decode.",
      "When encoding, choose Query value or path segment for a single piece, or Full URL to keep the URL structure.",
      "When decoding, tick Decode + as space if the text came from a web form.",
      "Select Convert and copy the result.",
    ],
    example: {
      input: "café & croissants",
      output: "caf%C3%A9%20%26%20croissants",
      note: "Encode mode, Query value or path segment.",
    },
    troubleshooting: [
      {
        problem: "Decoding reports a malformed sequence.",
        fix: "A % sign must be followed by two hex digits. A stray % in the text, such as 50% off, has to be written as %25.",
      },
      {
        problem: "An encoded URL no longer works.",
        fix: "You probably used Query value mode on a whole URL, which also encodes : and /. Use Full URL mode for complete URLs.",
      },
    ],
    faqs: [
      {
        question: "Why are spaces sometimes + and sometimes %20?",
        answer: "Form submissions use + for a space, while standard percent encoding uses %20. Use the plus option when decoding form data.",
      },
      {
        question: "Which characters are encoded?",
        answer: "Everything except letters, digits and a few safe symbols. Non-ASCII characters are encoded as their UTF-8 bytes.",
      },
    ],
  },

  "jwt-inspector": {
    seoTitle: "JWT Decoder: Read Header and Claims",
    about: [
      "Paste a JSON Web Token to read its header and payload, including the signing algorithm, the subject, the issuer and the expiry time in a readable date. It helps when you debug a 401 response or check which scopes an access token carries.",
      "This tool decodes only. It does not verify the signature, so a decoded token is not proof that the token is genuine. It also warns when a token declares the alg value none, which means it is unsigned.",
    ],
    steps: [
      "Paste the token. A leading Bearer prefix is fine.",
      "Select Decode.",
      "Read the header, payload and the expiry information in the output.",
    ],
    troubleshooting: [
      {
        problem: "The tool says the token does not have three parts.",
        fix: "A JWT has three Base64URL sections separated by dots. Copy the whole token without quotes, and do not include the word Authorization.",
      },
      {
        problem: "The payload is not readable JSON.",
        fix: "The token may be encrypted (a JWE with five parts) or may not be a JWT at all. Encrypted tokens cannot be read without the key.",
      },
    ],
    privacy: "The token is decoded locally and is never transmitted. Even so, treat real tokens as secrets: anyone who holds a valid token can use it until it expires.",
    faqs: [
      {
        question: "Does this verify the signature?",
        answer: "No. Verifying needs the issuer's key, and the decoder never asks for one. Always verify tokens on your server.",
      },
      {
        question: "Can other people read my token's contents?",
        answer: "Yes, anyone who has the token can decode it, because the payload is only encoded, not encrypted. Do not put secrets in JWT claims.",
      },
    ],
  },

  uuid: {
    seoTitle: "UUID Generator: v4 and v7 in Bulk",
    about: [
      "Generate random version 4 UUIDs or time-ordered version 7 UUIDs, from one to a thousand at a time. You can switch to uppercase or remove the hyphens to match the format your system expects.",
      "Version 7 UUIDs start with a timestamp, so they sort by creation time and keep database indexes tidier than random v4 values.",
    ],
    steps: [
      "Enter how many UUIDs you need.",
      "Pick version 4 (random) or version 7 (time-ordered).",
      "Choose uppercase or hyphens as needed.",
      "Select Generate, then copy or download the list.",
    ],
    troubleshooting: [
      {
        problem: "The count is rejected.",
        fix: "Enter a whole number from 1 to 1000.",
      },
      {
        problem: "Two UUIDs look almost the same.",
        fix: "Version 7 values created in the same millisecond share their first characters. They still differ in the random part and are unique.",
      },
    ],
    privacy: "UUIDs come from your browser's cryptographically secure random source (crypto.getRandomValues). Nothing is requested from a server.",
    faqs: [
      {
        question: "Which version should I use as a database key?",
        answer: "Version 7 is usually a better fit for primary keys, because new values land at the end of the index. Use version 4 when you do not want the creation time to be visible.",
      },
      {
        question: "Can two generated UUIDs collide?",
        answer: "In practice no. A v4 UUID has 122 random bits, so the chance of a duplicate is negligible.",
      },
    ],
  },

  "hash-generator": {
    seoTitle: "SHA-256 and SHA-512 Hash Generator",
    about: [
      "Compute SHA-1, SHA-256, SHA-384 or SHA-512 hashes of any text and show them as hex or Base64. The hashes come from the Web Crypto API built into your browser.",
      "Use it to produce a checksum, to compare a value against a hash published in documentation, or to check how a payload hashes before you implement signing in code. MD5 is not offered.",
    ],
    steps: [
      "Type or paste the text to hash. It is hashed exactly as entered, including spaces and line breaks.",
      "Choose one algorithm, or All.",
      "Choose hex or Base64 output.",
      "Select Hash and copy the digest.",
    ],
    example: {
      input: "abc",
      output: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
      note: "SHA-256, hex output.",
    },
    troubleshooting: [
      {
        problem: "My hash differs from the one my server computes.",
        fix: "A trailing newline or different line endings change the hash. Check that both sides hash exactly the same bytes, encoded as UTF-8.",
      },
      {
        problem: "I need to hash a file.",
        fix: "This tool hashes text only. Use sha256sum on Linux and macOS, or Get-FileHash in PowerShell, for files.",
      },
    ],
    faqs: [
      {
        question: "Can I use this to store passwords?",
        answer: "No. Fast hashes such as SHA-256 are unsuitable for passwords. Use a slow password hash such as bcrypt, scrypt or Argon2 on the server.",
      },
      {
        question: "Why is SHA-1 marked legacy?",
        answer: "Researchers have produced SHA-1 collisions, so it should not be used for signatures or integrity checks in new systems. Prefer SHA-256.",
      },
    ],
  },

  "regex-tester": {
    seoTitle: "Regex Tester for JavaScript Patterns",
    about: [
      "Try a JavaScript regular expression against sample text and see every match and capture group, including named groups. Type flags such as g (global), i (ignore case) and m (multiline) into the Flags box.",
      "The pattern runs with the JavaScript engine in your browser, so it behaves like regular expressions in Node.js and web apps. Other engines, including Java and PCRE, differ in details such as named-group syntax and lookbehind support. Patterns are limited to 1,000 characters and the test text to 200,000.",
    ],
    steps: [
      "Enter your pattern without the surrounding slashes.",
      "Set the flags you need. The default is g.",
      "Paste the text to test against, or pick a sample from Load example.",
      "Read the highlighted matches and the capture groups. Results update as you type.",
    ],
    troubleshooting: [
      {
        problem: "The pattern is reported as invalid.",
        fix: "The message comes from the JavaScript engine. Common causes are an unescaped ( or [ and a quantifier with nothing to repeat.",
      },
      {
        problem: "The test stops with a timeout message.",
        fix: "Patterns with nested quantifiers, such as (a+)+, can take exponential time on some inputs. Simplify the pattern or anchor it more tightly.",
      },
      {
        problem: "Only the first match is shown.",
        fix: "Add the g (global) flag to find every match in the text.",
      },
      {
        problem: "The tool says the flags are invalid.",
        fix: "Flags can only contain d, g, i, m, s, u, v and y, and each letter can appear once.",
      },
    ],
    privacy: "The pattern runs in a background Web Worker with a one-second limit, so a runaway expression cannot freeze the page. Your text is never sent anywhere.",
    faqs: [
      {
        question: "Will my pattern work the same in Java?",
        answer: "Often, but not always. Java uses its own engine, so check escapes, named groups and lookbehind rules before you copy a pattern across.",
      },
      {
        question: "What is catastrophic backtracking?",
        answer: "Some patterns force the engine to try a huge number of combinations on a near-match. The one-second limit stops the test when that happens.",
      },
    ],
  },

  timestamp: {
    seoTitle: "Unix Timestamp Converter (Epoch to Date)",
    about: [
      "Convert a Unix timestamp to a human-readable date in UTC and in your local time zone, or convert a date back to a timestamp. Seconds, milliseconds, microseconds and nanoseconds are all supported, and the unit can be detected for you.",
      "It helps when you read a created_at value from a database, compare times in logs from different services, or check when a token expires.",
    ],
    steps: [
      "Choose Timestamp to date, or Date to timestamp.",
      "Paste the value. For dates, ISO 8601 such as 2026-01-15T09:30:00Z works best.",
      "Leave the unit on Detect or pick one.",
      "Select Convert.",
    ],
    troubleshooting: [
      {
        problem: "The date is in 1970 or far in the future.",
        fix: "The unit is probably wrong. A 13-digit number is milliseconds, and a 10-digit number is seconds. Pick the unit explicitly.",
      },
      {
        problem: "The converted time is off by some hours.",
        fix: "A date without an offset is ambiguous. Add an offset such as +05:30 or Z, or choose whether to treat it as UTC.",
      },
    ],
    faqs: [
      {
        question: "What is a Unix timestamp?",
        answer: "The number of seconds since 1 January 1970 at 00:00:00 UTC. Java and JavaScript often use milliseconds instead.",
      },
      {
        question: "Does it handle daylight saving time?",
        answer: "Local times use the time zone rules of your browser, so daylight saving is applied for the date you enter.",
      },
    ],
  },

  diff: {
    seoTitle: "Text Diff Checker: Compare Two Texts",
    about: [
      "Compare two blocks of text and see which lines were added, removed or changed. It suits config files, SQL scripts, API responses and any text you would rather not paste into a shared document.",
      "You can ignore leading and trailing whitespace on each line so that indentation changes do not hide the real edits.",
    ],
    steps: [
      "Paste the original text in the left box and the changed text in the right box, or pick a sample from Load example.",
      "Choose whether to ignore leading and trailing whitespace.",
      "Select Compare, or press Ctrl+Enter.",
      "Read the highlighted additions and removals, then copy or download the patch.",
    ],
    troubleshooting: [
      {
        problem: "Every line shows as changed.",
        fix: "Line endings or indentation probably differ. Turn on the whitespace option, and check whether one side uses tabs and the other spaces.",
      },
      {
        problem: "The comparison is slow.",
        fix: "Very large inputs take longer to compare. Split the files or compare only the relevant section.",
      },
    ],
    faqs: [
      {
        question: "Is the text I compare uploaded?",
        answer: "No. The comparison runs in your browser.",
      },
      {
        question: "Can it compare JSON structurally?",
        answer: "No. It compares text line by line. Format both JSON documents with sorted keys first to get a useful comparison.",
      },
    ],
  },
};
