import { COMPOSIO_LABEL, COMPOSIO_SOURCE, type ComposioStatus } from "@/lib/composio";

const SHORT: Record<ComposioStatus, string> = {
  managed: "Composio-managed",
  byo: "Bring your own",
  unlisted: "Not on Composio",
  unknown: "Unknown",
};

export function ComposioBadge({ status, short }: { status: ComposioStatus; short?: boolean }) {
  if (status === "unknown") return null;
  return (
    <span className={`cbadge cb-${status}`} title={`${COMPOSIO_LABEL[status]} (source: ${COMPOSIO_SOURCE})`}>
      {status === "managed" && <span aria-hidden="true">✓ </span>}
      {short ? SHORT[status] : COMPOSIO_LABEL[status]}
    </span>
  );
}
