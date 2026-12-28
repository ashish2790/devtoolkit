"use client";

import { Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { copyText } from "@/lib/clipboard";
import { downloadText } from "@/lib/download";

export function CopyButton({ value, disabled }: { value: string; disabled?: boolean }) {
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={disabled || !value}
      onClick={async () => {
        if (await copyText(value)) toast.success("Copied to clipboard");
        else toast.error("Couldn't copy. Select the output and press Ctrl+C.");
      }}
    >
      <Copy aria-hidden="true" /> Copy
    </Button>
  );
}

export function DownloadButton({
  value,
  filename,
  mimeType,
  disabled,
}: {
  value: string;
  filename: string;
  mimeType: string;
  disabled?: boolean;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={disabled || !value}
      onClick={() => downloadText(value, filename, mimeType)}
    >
      <Download aria-hidden="true" /> Download
    </Button>
  );
}
