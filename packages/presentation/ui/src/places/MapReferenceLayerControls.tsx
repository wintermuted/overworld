import React from "react";
import { useTranslation } from "react-i18next";
import "./PlaceFilters.scss";

/** The small sample of a map layer's style shown next to its label. */
export interface ReferenceLayerSwatch {
  /** Whether the layer is drawn as lines or as points. */
  kind: "line" | "point";
  /** The CSS color of the line or point. */
  color: string;
  /** Whether a line swatch is dashed. Ignored for points. */
  dashed?: boolean;
  /** Whether a point swatch is square instead of round. Ignored for lines. */
  square?: boolean;
  /** An extra CSS class for the swatch. */
  className?: string;
}

/** A map layer the user can turn on or off. */
export interface MapReferenceLayer {
  /**
   * The layer's ID. It's also its checkbox's value, so tests can find the
   * checkbox in any language.
   */
  id: string;
  /** The layer's display name. */
  label: string;
  /** Whether the layer is shown. */
  checked: boolean;
  /** Called when the user toggles the layer, with whether it is now shown. */
  onChange: (checked: boolean) => void;
  /** An icon shown before the label. Without it, no icon is shown. */
  icon?: React.ReactNode;
  /** A sample of the layer's style. Without it, no swatch is shown. */
  swatch?: ReferenceLayerSwatch;
  /** An extra CSS class for the layer's checkbox label. */
  className?: string;
  /** Help text shown after the layer's label. */
  help?: React.ReactNode;
  /** Content shown after the layer, such as a loading indicator. */
  status?: React.ReactNode;
  /** Content shown under the layer while it is checked, such as options. */
  children?: React.ReactNode;
}

/** Props for {@link MapReferenceLayerControls}. */
export interface MapReferenceLayerControlsProps {
  /** The accessible name of the layer list. Defaults to "Map layers". */
  label?: string;
  /** The layers, in display order. */
  layers: readonly MapReferenceLayer[];
}

/** Lets the user turn map reference layers on and off with checkboxes. */
export function MapReferenceLayerControls({
  label,
  layers,
}: MapReferenceLayerControlsProps) {
  const { t } = useTranslation("ui");
  return (
    <fieldset className="transit-places-map-layers">
      <legend className="wm-sr-only">{label ?? t("places.mapLayers")}</legend>
      {layers.map((layer) => (
        <React.Fragment key={layer.id}>
          <div className="transit-places-layer-row">
            <label
              className={`transit-places-category${layer.className ? ` ${layer.className}` : ""}`}
            >
              <input
                type="checkbox"
                value={layer.id}
                checked={layer.checked}
                onChange={(event) => layer.onChange(event.target.checked)}
              />
              {layer.icon}
              {layer.swatch && (
                <span
                  aria-hidden="true"
                  className={`${layer.swatch.kind === "line" ? "transit-place-line-swatch" : "transit-place-context-swatch"}${layer.swatch.className ? ` ${layer.swatch.className}` : ""}`}
                  style={
                    layer.swatch.kind === "line"
                      ? {
                          borderColor: layer.swatch.color,
                          borderTopStyle: layer.swatch.dashed
                            ? "dashed"
                            : undefined,
                        }
                      : {
                          color: layer.swatch.color,
                          borderRadius: layer.swatch.square ? 0 : undefined,
                        }
                  }
                />
              )}
              <span className="transit-places-layer-label">{layer.label}</span>
            </label>
            {layer.help && (
              <span className="transit-places-layer-help">{layer.help}</span>
            )}
            {layer.status}
          </div>
          {layer.checked && layer.children}
        </React.Fragment>
      ))}
    </fieldset>
  );
}
