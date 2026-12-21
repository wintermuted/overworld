import { Button } from "@wintermuted/ui-react";
import cx from "classnames";
import React from "react";
import FontAwesome from "react-fontawesome";
import { Translation } from "react-i18next";

/** Props for {@link ReloadButton}. */
interface Props {
  /** Called when the user clicks the button. */
  onClick: (e) => void;
  /**
   * Whether a reload is in progress. Disables the button and spins its icon.
   */
  disabled: boolean;
  /** Extra CSS classes for the button. */
  className?: string;
  /** Content shown after the reload icon. */
  children?: any;
}

/** Shows a button that reloads a stop's arrivals. */
export default class ReloadButton extends React.PureComponent<Props> {
  /** Renders the button. */
  public render() {
    return (
      <Translation>
        {(t) => this.renderButton(t("buttons.reloadArrivals"))}
      </Translation>
    );
  }

  /** Renders the button, with `reloadTitle` as its tooltip. */
  private renderButton(reloadTitle: string) {
    const { disabled, className, children } = this.props;
    const classes = cx("reload-button", className);

    return (
      <Button
        disabled={disabled}
        title={reloadTitle}
        className={classes}
        onClick={this.props.onClick}
      >
        {disabled && <FontAwesome name="refresh" spin={true} size="2x" />}
        {!disabled && <FontAwesome name="refresh" size="2x" />}
        {children}
      </Button>
    );
  }
}
