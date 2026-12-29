import { webcrypto } from "node:crypto";
import type { ComponentType } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Base64Tool from "@/features/tools/encoding/base64-tool";
import UrlTool from "@/features/tools/encoding/url-tool";
import HashGeneratorTool from "@/features/tools/security/hash-tool";
import JwtDecoderTool from "@/features/tools/security/jwt-tool";
import XmlFormatterTool from "@/features/tools/text/xml-formatter-tool";

const value = (name: string) => (screen.getByRole("textbox", { name }) as HTMLTextAreaElement).value;

async function loadExample(id: string) {
  const user = userEvent.setup();
  await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), id);
  return user;
}

describe("XML Formatter", () => {
  it("formats a SOAP example and explains invalid XML", async () => {
    render(<XmlFormatterTool />);
    const user = await loadExample("soap");
    expect(value("Formatted XML")).toContain("\n  <soap:Body>\n    <GetOrder");

    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "invalid");
    expect(screen.getByRole("alert")).toHaveTextContent(/Invalid XML/);
  });
});

describe("Base64 Encoder / Decoder", () => {
  it("switches to decode mode from an example and swaps back", async () => {
    render(<Base64Tool />);
    const user = await loadExample("basic-auth");
    expect(screen.getByRole("combobox", { name: "Mode" })).toHaveValue("decode");
    expect(value("Decoded text")).toBe("devtoolkit:not-a-real-password");

    await user.click(screen.getByRole("button", { name: "Swap" }));
    expect(screen.getByRole("combobox", { name: "Mode" })).toHaveValue("encode");
    expect(value("Text to encode")).toBe("devtoolkit:not-a-real-password");
    expect(value("Base64 output")).toBe("ZGV2dG9vbGtpdDpub3QtYS1yZWFsLXBhc3N3b3Jk");
  });
});

describe("URL Encoder / Decoder", () => {
  it("decodes the example and shows decode-only options", async () => {
    render(<UrlTool />);
    await loadExample("decode");
    expect(value("Decoded output")).toBe("https://example.com/search?q=café&page=2");
    expect(screen.getByRole("checkbox", { name: "Decode + as space (form data)" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Encode as" })).not.toBeInTheDocument();
  });
});

describe("JWT Decoder", () => {
  it("decodes an access token and flags unsigned tokens", async () => {
    render(<JwtDecoderTool />);
    const user = await loadExample("access-token");
    expect(value("Decoded token")).toContain('"sub": "user-1042"');
    expect(value("Decoded token")).toContain("Present, not verified.");

    await user.selectOptions(screen.getByRole("combobox", { name: "Load example" }), "alg-none");
    // The status line (a <p>) announces the warning; the output textarea also contains it.
    expect(screen.getByText(/alg is "none"/, { selector: "p" })).toBeInTheDocument();
  });
});

describe("Hash Generator", () => {
  it("hashes asynchronously with Web Crypto", async () => {
    vi.stubGlobal("crypto", webcrypto);
    render(<HashGeneratorTool />);
    await loadExample("abc");
    await waitFor(() =>
      expect(value("Hash")).toContain(
        "SHA-256: ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
      ),
    );
  });
});

describe.each<[string, ComponentType, string, string]>([
  ["XML Formatter", XmlFormatterTool, "Format", "<secret>value</secret>"],
  ["Base64", Base64Tool, "Convert", "secret value"],
  ["URL", UrlTool, "Convert", "secret value"],
  ["JWT Decoder", JwtDecoderTool, "Decode", "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJzZWNyZXQifQ.c2ln"],
  ["Hash Generator", HashGeneratorTool, "Hash", "secret value"],
])("%s privacy", (_name, Tool, action, sample) => {
  it("processes input without any network request", async () => {
    vi.stubGlobal("crypto", webcrypto);
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, "open");
    const beacon = vi.fn();
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, value: beacon });

    const user = userEvent.setup();
    render(<Tool />);
    await user.click(screen.getAllByRole("textbox")[0]);
    await user.paste(sample);
    await user.click(screen.getByRole("button", { name: action }));
    await waitFor(() => expect(screen.getAllByRole("textbox")[1]).not.toHaveValue(""));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
  });
});
