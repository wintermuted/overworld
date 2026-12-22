import { Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import React, { useId, useState } from "react";
import FontAwesome from "react-fontawesome";
import "./CollapsiblePane.scss";

/** Props for {@link CollapsiblePane}. */
interface Props {
  /** A class name for the pane contents. Currently unused. */
  className: string;
  /** The heading shown in the card header, which also labels the toggle. */
  title: string;
  /** Whether the pane starts open. Defaults to `true`. */
  open?: boolean;
  /** The content shown in the card body while the pane is open. */
  children?: React.ReactNode;
}

/**
 * Shows content in a card whose header is a button that shows or hides the
 * content.
 */
export default function CollapsiblePane({
  title,
  open = true,
  children,
}: Props) {
  const [expanded, setExpanded] = useState(open);
  const contentId = useId();

  return (
    <Card className="collapsible-pane">
      <CardHeader>
        <button
          type="button"
          className="collapsible-pane-toggle"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((value) => !value)}
        >
          <FontAwesome
            name={expanded ? "chevron-down" : "chevron-right"}
            className="collapsible-pane-icon"
          />
          <span>{title}</span>
        </button>
      </CardHeader>
      <CardBody id={contentId} hidden={!expanded}>
        {children}
      </CardBody>
    </Card>
  );
}
