import React from "react";
import MainNavigationMenu from "./MainNavigationMenu";

/** Props for {@link MainNavigationComponent}. */
interface Props {
  /** The number of bookmarked stops. Currently unused by the menu. */
  numberOfBookmarks: number;
  /** When arrivals were last loaded. Currently unused by the menu. */
  timeOfLastLoad: string;
}

/** Shows the app's main navigation menu. */
export default class MainNavigationComponent extends React.Component<Props> {
  /** Shows the main navigation menu. */
  public render() {
    const { numberOfBookmarks, timeOfLastLoad } = this.props;

    return (
      <MainNavigationMenu
        numberOfBookmarks={numberOfBookmarks}
        timeOfLastLoad={timeOfLastLoad}
      />
    );
  }
}
