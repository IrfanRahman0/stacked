import { hideValuesInLogs } from "./safe-log";

// Next.js runs this once, before the first request.
export function register() {
  hideValuesInLogs();
}
