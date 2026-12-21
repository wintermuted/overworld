import { Badge } from "@wintermuted/ui-react";

/** Shows a stop's location ID, given as `locationId`, in a badge. */
export default function StopLocationIndicator({
  locationId,
}: {
  locationId: number;
}) {
  return <Badge>{locationId}</Badge>;
}
