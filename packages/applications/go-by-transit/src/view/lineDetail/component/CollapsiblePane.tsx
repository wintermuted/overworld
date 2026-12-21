import { Card, CardBody, CardHeader } from "@wintermuted/ui-react";
import React from "react";
import "./CollapsiblePane.scss";

/** Props for {@link CollapsiblePane}. */
interface Props {
  /** A class name for the pane contents. Currently unused. */
  className: string;
  /** The heading shown in the card header. */
  title: string;
  /** Whether the pane starts open. Currently always treated as `true`. */
  open: boolean;
  /** The content shown in the card body. */
  children?: React.ReactNode;
}

/** The state of {@link CollapsiblePane}. */
interface State {
  /** Whether the pane is open. */
  open: boolean;
}

/**
 * Shows content in a card with a title.
 *
 * The pane tracks an open state, but the contents are always shown.
 */
export default class CollapsiblePane extends React.Component<Props, State> {
  private static getPaneContents(className, children) {
    return (
      // <article className={`${className}`}>
      <div>{children}</div>
      // </article>
    );
  }

  /** Creates a pane that starts open. */
  constructor(props) {
    super(props);

    this.state = {
      open: this.props.open || true,
    };

    this.handleToggleClick = this.handleToggleClick.bind(this);
  }

  /** Toggles whether the pane is open. */
  public handleToggleClick() {
    this.setState({
      open: !this.state.open,
    });
  }

  /** Shows the title and contents in a card. */
  public render() {
    const { title, className, children } = this.props;
    const { open } = this.state;

    return (
      <Card>
        <CardHeader>{title}</CardHeader>
        <CardBody>
          {CollapsiblePane.getPaneContents(className, children)}
        </CardBody>
      </Card>
    );
  }
}
