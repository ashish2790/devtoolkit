import { executeRegex, type RegexRequest } from "./regex";

type Incoming = { id: number; request: RegexRequest };

/** Typed structurally: the "webworker" lib conflicts with the DOM lib used by the rest of the app. */
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Incoming>) => void) | null;
  postMessage: (message: unknown) => void;
};

scope.onmessage = (event) => {
  const { id, request } = event.data;
  scope.postMessage({ id, result: executeRegex(request) });
};
