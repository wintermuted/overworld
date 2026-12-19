import React from "react";
import { useParams } from "react-router-dom";
import LineDetailView from "./LineDetailView";

/** Shows the details of the route whose ID is in the URL's `id` parameter. */
function LineDetailComponent() {
  const { id } = useParams();

  return <LineDetailView id={Number(id)} />;
}

export default LineDetailComponent;
