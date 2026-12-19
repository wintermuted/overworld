import { Button } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { Direction, TrimetRoute } from "../../api/trimet/interfaces/types";

/** Props for {@link ModalContent}. */
interface Props {
  /** The route to describe. Nothing is shown for it when it is `undefined`. */
  route: TrimetRoute;
  /** Called when the user clicks the close button. */
  closeModal: () => void;
}

/** Returns the header, with a title and a close button. */
function getHeader(closeModal: () => void) {
  return (
    <header className="info-header">
      <h4>Route Info</h4>
      <div className="close-button-container">
        <Button onClick={closeModal} name="Close" title="Close">
          <FontAwesome name="times" />
        </Button>
      </div>
    </header>
  );
}

/** Returns a list for each route direction, showing its name and ID. */
function getRouteDirections(routeDirections: Direction[]) {
  return routeDirections.map((route: Direction) => {
    return (
      <ul key={route.dir}>
        <li>
          {route.desc} | {route.dir}
        </li>
      </ul>
    );
  });
}

/**
 * Returns a section with a route's name, type and directions, or `null` when
 * there is no route.
 */
function getSection(route: TrimetRoute) {
  if (!route) {
    return null;
  }

  return (
    <section>
      <h5>{route.desc}</h5>
      <p>Type: {route.type}</p>
      <h4>Directions:</h4>
      {getRouteDirections(route.dir)}
    </section>
  );
}

/** Shows a route's name, type and directions, with a close button. */
export default function ModalContent({ route, closeModal }: Props) {
  return (
    <div className="modal-content">
      {getHeader(closeModal)}
      {getSection(route)}
    </div>
  );
}
