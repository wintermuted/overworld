import mapboxgl from "mapbox-gl";
import React, { Component } from "react";
import { setCurrentLocationMarker } from "../../view/nearby/util/currentLocationMarker.util";
import { mountMapCenteredOnLocation } from "../../view/nearby/util/mapbox/mapboxUtils";

mapboxgl.accessToken =
  "pk.eyJ1IjoiamFtZXNvbm55ZWhvbHQiLCJhIjoiY2p3NWoyamV0MTk1dDQ0cGNmdGZkenViMiJ9.TqDD3r62vlPzVgPnYjocsg";

/**
 * A map position as `[longitude, latitude]`, despite the name, in the order
 * Mapbox uses.
 */
export type LatLngCoords = number[];

/** Props for {@link Map}. */
interface Props {
  /** The position to center the map on and mark as the current location. */
  currentLocation: LatLngCoords;
}

/** Shows a Mapbox map centered on a location, with a marker on it. */
class Map extends Component<Props> {
  private mapContainer: HTMLDivElement;
  private map: mapboxgl.Map;

  /** Creates the map once the container is mounted. */
  public componentDidMount() {
    const { currentLocation } = this.props;
    this.initializeMap(currentLocation);
  }

  /** Removes the map and frees its resources. */
  public componentWillUnmount() {
    this.map.remove();
  }

  /** Renders the map container. */
  public render() {
    const style = {
      height: 400,
      position: "relative",
      width: "100%",
    };
    const map = (
      <div
        // @ts-ignore
        style={style}
        ref={(el) => {
          this.mapContainer = el;
        }}
      />
    );

    return (
      <div>
        {map}
        <br />
        <br />
      </div>
    );
  }

  private initializeMap(currentLocation: LatLngCoords) {
    this.map = mountMapCenteredOnLocation(this.mapContainer, currentLocation);
    this.map.on("load", () => {
      setCurrentLocationMarker(this.map, currentLocation);
    });
  }
}

export default Map;
