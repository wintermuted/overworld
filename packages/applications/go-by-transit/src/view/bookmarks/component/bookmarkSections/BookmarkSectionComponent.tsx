import { Card, CardHeader, CardBody } from "@wintermuted/ui-react";
import { isEmpty, map } from "lodash";
import React, { Component } from "react";
import { Trans } from "react-i18next";
import { StopLocation } from "../../../../api/trimet/interfaces/types";
import { RouteBookmark } from "../../../../api/localstorage/routeBookmarks";
import { RemoveBookmarkButton } from "../../../../component/buttons/RemoveBookmarkButton";
import StopContainer from "../../../nearbyStops/containers/StopContainer";
import "./BookmarkSectionComponent.css";
import { BookmarkSectionNav } from "./BookmarkSectionNav";
import BookmarkedRouteItem from "../BookmarkedRouteItem";

/** Props for {@link BookmarkSectionComponent}. */
interface Props {
  /** The section's name. */
  name: string;
  /** The section's ID. */
  id: number;
  /** The bookmarked stops in the section. */
  bookmarksInSection: StopLocation[];
  /** The bookmarked routes in the section. */
  routesInSection: RouteBookmark[];
  /** Called when the user deletes the section, with the section ID. */
  removeBookmarkSection: (bookmarkSectionId: number) => void;
  /** All of the user's bookmarked stops. Not used when rendering. */
  allBookmarks: StopLocation[];
  /**
   * Called when the user removes a stop from the section, with the section ID
   * and the stop's location ID.
   */
  removeBookmarkFromSection: (
    bookmarkSectionId: number,
    stopId: number,
  ) => void;
  /**
   * Called when the user removes a route from the section, with the section ID
   * and the route number.
   */
  removeRouteFromSection: (bookmarkSectionId: number, routeId: number) => void;
  /**
   * Called when the user edits the section name, with the section ID and the
   * new name.
   */
  updateBookmarkSectionName: (
    bookmarkSectionId: number,
    bookmarkSectionName: string,
  ) => void;
}

/** State of {@link BookmarkSectionComponent}. */
interface State {
  /** Whether the section's edit controls are shown. */
  editMode: boolean;
}

/**
 * Shows a bookmark section as a card listing its stops and routes. In edit
 * mode, the user can rename or delete the section and add or remove items.
 */
export default class BookmarkSectionComponent extends Component<Props, State> {
  /** Creates the section with edit mode off. */
  constructor(props) {
    super(props);

    this.state = {
      editMode: false,
    };

    this.toggleEditMode = this.toggleEditMode.bind(this);
  }

  /**
   * Renders a list item for each stop in the section, with a remove button in
   * edit mode.
   *
   * @param bookmarkedStops - The stops in the section.
   * @param id - The section's ID.
   * @param hasRoutes - Whether the section also has routes.
   * @returns The list items, a prompt to add stops or routes when the section
   *   is empty, or `null` when there are no stops but there are routes.
   */
  public getBookmarksInSection(
    bookmarkedStops: StopLocation[],
    id: number,
    hasRoutes: boolean,
  ) {
    if (isEmpty(bookmarkedStops)) {
      if (hasRoutes) {
        return null;
      }
      return (
        <p className="bookmark-section-add-more">
          <Trans i18nKey="bookmarks.sections.empty" />
        </p>
      );
    }
    const { removeBookmarkFromSection } = this.props;
    const onRemoveBookmarkFromSection = removeBookmarkFromSection
      ? removeBookmarkFromSection.bind(this, id)
      : undefined;

    return map(bookmarkedStops, (stopLocation) => {
      if (isEmpty(stopLocation)) {
        return null;
      }

      const locationId =
        stopLocation && stopLocation.locid
          ? stopLocation.locid
          : stopLocation.id;

      return (
        <li key={locationId}>
          <div className="bookmark-stop-wrapper">
            <div className="bookmark-flex-container">
              <div className="bookmark-stop-flex-item">
                <StopContainer
                  showArrivals={false}
                  locationId={locationId}
                  onRouteIndicatorClick={undefined}
                />
              </div>
              {this.state.editMode && (
                <div className="bookmark-remove-flex-item">
                  <RemoveBookmarkButton
                    stopId={locationId}
                    removeBookmarkFromSection={onRemoveBookmarkFromSection}
                  />
                </div>
              )}
            </div>
          </div>
        </li>
      );
    });
  }

  /** Renders the section card. */
  public render() {
    const {
      name,
      bookmarksInSection,
      routesInSection,
      id,
      updateBookmarkSectionName,
      removeBookmarkSection,
      removeRouteFromSection,
    } = this.props;

    const onUpdateBookmarkSectionName = updateBookmarkSectionName
      ? updateBookmarkSectionName.bind(this, id)
      : undefined;
    const removeSection =
      removeBookmarkSection && removeBookmarkSection.bind(this, id);

    return (
      <Card key={id}>
        <CardHeader>
          <BookmarkSectionNav
            name={name}
            toggleEditMode={this.toggleEditMode}
            editMode={this.state.editMode}
            removeBookmarkSection={removeSection}
            updateBookmarkSectionName={onUpdateBookmarkSectionName}
            bookmarkSectionId={id}
          />
        </CardHeader>
        <CardBody>
          <ul className="bookmark-section-bookmarks">
            {this.getBookmarksInSection(
              bookmarksInSection,
              id,
              routesInSection.length > 0,
            )}
            {routesInSection.map((route) => (
              <BookmarkedRouteItem
                key={route.route}
                route={route}
                onRemove={
                  this.state.editMode
                    ? (routeId) => removeRouteFromSection(id, routeId)
                    : undefined
                }
              />
            ))}
          </ul>
        </CardBody>
      </Card>
    );
  }

  /** Turns edit mode on or off. */
  public toggleEditMode() {
    this.setState({
      editMode: !this.state.editMode,
    });
  }
}
