"use client";

import * as React from "react";
import { Alert } from "@/components/ui/alert";
import { TOOL_IMPLEMENTATIONS } from "../implementations";
import { addRecent } from "../preferences";

export function ToolWorkspace({ toolId }: { toolId: string }) {
  React.useEffect(() => {
    addRecent(toolId);
  }, [toolId]);

  const Implementation = TOOL_IMPLEMENTATIONS[toolId];
  if (!Implementation) {
    return (
      <Alert title="This tool is not available yet">
        It is being built. In the meantime, try one of the related tools below.
      </Alert>
    );
  }
  return <Implementation />;
}
