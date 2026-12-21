import { Button } from "@wintermuted/ui-react";
import React from "react";
import FontAwesome from "react-fontawesome";
import { useTranslation } from "react-i18next";
import { Direction, TrimetRoute } from "../../api/trimet/interfaces/types";

/** Props for {@link ModalContent}. */
interface Props {
  /** The route to describe. Nothing is shown for it when it is `undefined`. */
  route: TrimetRoute;
  /** Called when the user clicks the close button. */
  closeModal: () => void;
}

/** Shows the header, with a title and a close button. */
function Header({ closeModal }: { closeModal: () => void }) {
  const { t } = useTranslation();
  return (
    <header className="info-header">
      <h4>{t("routeInfo.title")}</h4>
      <div className="close-button-container">
        <Button onClick={closeModal} name="Close" title={t("routeInfo.close")}>
          <FontAwesome name="times" />
        </Button>
      </div>
    </header>
  );
}

/**
 * Returns a list for each route direction, showing its name and ID, which are
 * TriMet data and aren't translated.
 */
function getRouteDirections(routeDirections: Direction[]) {
  return routeDirections.map((route: Direction) => {
    return (
      <ul key={route.dir}>
        <li translate="no">
          {route.desc} | {route.dir}
        </li>
      </ul>
    );
  });
}

/**
 * Shows a section with a route's name, type and directions, or nothing when
 * there is no route.
 */
function Section({ route }: { route: TrimetRoute }) {
  const { t } = useTranslation();
  if (!route) {
    return null;
  }

  return (
    <section>
      <h5 translate="no">{route.desc}</h5>
      <p>{t("routeInfo.type", { type: route.type })}</p>
      <h4>{t("routeInfo.directions")}</h4>
      {getRouteDirections(route.dir)}
    </section>
  );
}

/** Shows a route's name, type and directions, with a close button. */
export default function ModalContent({ route, closeModal }: Props) {
  return (
    <div className="modal-content">
      <Header closeModal={closeModal} />
      <Section route={route} />
    </div>
  );
}
