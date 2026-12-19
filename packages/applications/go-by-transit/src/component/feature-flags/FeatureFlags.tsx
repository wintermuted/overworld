import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { clearWalkingCache } from "../../api/mapbox/walking";

/** The app's experimental feature flags, and a way to change them. */
interface FeatureFlags {
  /** Whether walking estimates from Mapbox are turned on. */
  walkingEnabled: boolean;
  /** Turns walking estimates on or off. */
  setWalkingEnabled: (enabled: boolean) => void;
}

const FeatureFlagsContext = createContext<FeatureFlags | undefined>(undefined);

/**
 * Provides the app's feature flags to its children. All flags start off and
 * reset on reload. Turning walking estimates off clears the walking cache.
 */
export function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const [walkingEnabled, setWalkingEnabled] = useState(false);

  useEffect(() => {
    if (!walkingEnabled) clearWalkingCache();
    return () => clearWalkingCache();
  }, [walkingEnabled]);

  return (
    <FeatureFlagsContext.Provider value={{ setWalkingEnabled, walkingEnabled }}>
      {children}
    </FeatureFlagsContext.Provider>
  );
}

/**
 * Returns the app's feature flags.
 *
 * @throws `Error` if called outside a {@link FeatureFlagsProvider}.
 */
export function useFeatureFlags(): FeatureFlags {
  const flags = useContext(FeatureFlagsContext);
  if (!flags) throw new Error("Feature flags require FeatureFlagsProvider.");
  return flags;
}
