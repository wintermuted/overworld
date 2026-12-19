import { Badge } from "@wintermuted/ui-react";
import FontAwesome from "react-fontawesome";

/** Props for {@link RouteIndicator}. */
interface Props {
  /** The route number, shown when there is no `routeLabel`. */
  routeId: number;
  /**
   * The rail line's name. When set, a train badge with this label is shown
   * instead of a bus badge.
   */
  routeLabel?: string;
  /** Whether to add "Bus" after a bus route number. Defaults to `false`. */
  verbose?: boolean;
}

/**
 * Shows a badge for a route: a train badge with its line name, a bus badge
 * with its number, or "-" when there is neither.
 */
export default function RouteIndicator({ routeId, routeLabel, verbose }: Props) {
  if (routeLabel) {
    return (
      <Badge tone="neutral">
        <FontAwesome name="train" />
        <span className="route-indicator-text">{routeLabel}</span>
      </Badge>
    );
  }
  if (!routeId) return <>{routeId || "-"}</>;
  return (
    <Badge tone="neutral">
      <FontAwesome name="bus" />
      <span>{routeId} {verbose && "Bus"}</span>
    </Badge>
  );
}
