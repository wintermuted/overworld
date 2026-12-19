import React from "react";

/** Props for {@link RouteDescription}. */
interface Props {
  /** The route's description, such as its name. */
  description: string;
}

/** Shows a route's description. */
export default function RouteDescription({ description }: Props) {
  return (
    <span className="route-description">
      <span>{description}</span>
    </span>
  );
}
