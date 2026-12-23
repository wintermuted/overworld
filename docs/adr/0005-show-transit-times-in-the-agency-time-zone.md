# 0005: Show transit times in the agency time zone, labelled when the device's offset differs

- Status: Accepted
- Date: 2026-12-21
- Supersedes: None
- Superseded by: None
- Status note: Since [#1090](https://github.com/wintermuted/overworld/issues/1090), the map's vehicle report times follow the time display settings, and `@overworld/maps` has no `AGENCY_TIME_ZONE` of its own. Since [#1129](https://github.com/wintermuted/overworld/issues/1129), the pseudo-locales format times unlike English, with a 24-hour clock and accented zone names, and formatted times no longer carry `translate="no"`.

## Context

Recorded after the implementation merged. Until 2026-12-21, the default time zone setting meant whichever zone each view chose. Most views showed the device's local time, and trip directions showed Pacific time. The settings panel said "Current default: device local time; trip directions use Pacific time." `TimeDisplay` always formatted with `Intl.DateTimeFormat("en-US")`, and two nearby views added their own "Pacific" notes beside their times.

Two sources set the direction:

- wintermuted's internationalization standard (`i18n/STANDARD.md` in the private wintermuted/corpo repository; see [ADR 0004](0004-adopt-i18next-with-a-shared-i18n-package.md)) says a time tied to a place, such as a transit departure, keeps that place's time zone and labels it, with `{ timeZone: 'America/Los_Angeles', timeZoneName: 'short' }` as its example.
- [#1058](https://github.com/wintermuted/overworld/issues/1058) asked to keep transit times in the agency's time zone, formatted for the active language, and [#1059](https://github.com/wintermuted/overworld/issues/1059) to label the zone.

[#1071](https://github.com/wintermuted/overworld/pull/1071) records the rule that was chosen, and the internationalization guide says why it compares offsets rather than zone names. Neither records the other options weighed. They were weighed while #1059 was planned, in messages outside the issue and pull request. See [Alternatives considered](#alternatives-considered).

## Decision

We will show transit times in the agency's time zone, `America/Los_Angeles`, by default, formatted for the active language. We will add the zone's short name, such as `3:05 PM PST`, only when the zone a time is shown in has a different UTC offset from the device's at that instant.

- The rule compares UTC offsets at the instant shown, not zone names. A reader in Portland or Vancouver sees `3:05 PM`, and a reader in New York sees `3:05 PM PST`. A reader in Phoenix sees no label in summer, when Arizona's offset matches Pacific daylight time, and `PST` in winter.
- The same rule covers the other settings. A reader who picks the device's time zone never sees a label. One who picks UTC sees `UTC` whenever the device's offset isn't zero at that instant: a device in London sees it in summer but not in winter, and a device set to UTC, or in Reykjavik, never sees it.
- `needsTimeZoneLabel(timeZone, at, device?)` in `@overworld/i18n` decides. `formatDisplayTime` and `useTimeDisplay().formatTime` in `@overworld/ui` apply it to the times views show, and `@overworld/maps` applies it to the vehicle report times in its map tooltips. Views format times through `useTimeDisplay()` and don't add zone labels or "Pacific" notes of their own.
- The agency's zone is set as `AGENCY_TIME_ZONE` in `@overworld/ui`. `@overworld/maps`, which doesn't depend on `@overworld/ui`, keeps its own copy in `vehicleTooltip.ts`. The time zone setting reads "Transit agency time (Pacific)", and its note explains the label.
- The clock follows the language's usual clock, 12-hour for English and 24-hour for most others, until the reader picks one.
- Tests run on a device in the agency's zone: `vitest.config.mts` sets `TZ` to `America/Los_Angeles`. Tests of the label pass the device's zone explicitly, and cover a device in another zone, a device in another zone on the same offset, the daylight saving time edge, and the UTC setting on a device on UTC and on one on Pacific time.

## Alternatives considered

- Keep the device's time zone by default, as before 2026-12-21. #1058 and the standard rule this out: a transit time belongs to its agency's zone.
- Reconstructed from the planning of #1059, which isn't in the repository: label every transit time, as the standard's example does. This is the closest match to the standard, but it adds a zone name to every time, including the header clock and compact arrival lists, and tells a reader in the agency's zone nothing new.
- Label a time whenever the device's zone isn't `America/Los_Angeles`, comparing zone names. [Internationalization](../internationalization.md#times-and-distances) and `needsTimeZoneLabel`'s documentation explain why offsets are compared instead: a reader in Vancouver, on the same clock, would get a label they don't need, and a reader in Phoenix would get one in summer, when Arizona's clock matches.

## Consequences

- Readers on Pacific time, or on the same offset at that moment, see plain times. Readers elsewhere can't mistake an agency time for their own clock.
- One function decides, so every view labels times the same way, and a new view gets the rule by using `useTimeDisplay()`.
- The map's vehicle report times always use the agency's zone and the language's usual clock. They don't follow the reader's time zone or clock settings.
- This is narrower than corpo's standard, which labels every time tied to a place. A time read on a device in the agency's zone has no label, so a screenshot of it doesn't say which zone it's in.
- The label depends on the device's zone and the date. A reader whose offset matches Pacific for only part of the year, such as in Phoenix, sees it appear and disappear with daylight saving time.
- Tests depend on the device's zone. Without the `TZ` setting, CI, which runs in UTC, would label every time shown in the agency's zone.
- In the pseudo-locales, `Intl` formats like English, so `PM` and `PST` stay in ASCII letters. Formatted times are shown in elements with `translate="no"` ([wintermuted/corpo#273](https://github.com/wintermuted/corpo/issues/273) tracks making the pseudo-locales exercise formatting).
- One agency zone is assumed, and changing it means changing both constants. Supporting an agency in another zone means choosing the zone per agency or per stop, in a new ADR that supersedes this one.

## Evidence and references

- [Times and distances](../internationalization.md#times-and-distances) in the internationalization guide.
- [`timeZone.ts`](../../packages/util/i18n/src/timeZone.ts) and [`distanceAndTimeZone.test.ts`](../../packages/util/i18n/src/distanceAndTimeZone.test.ts) in `@overworld/i18n`.
- [`TimeDisplay.tsx`](../../packages/presentation/ui/src/TimeDisplay.tsx), [`timePreferences.ts`](../../packages/presentation/ui/src/timePreferences.ts), [`TimeDisplay.test.ts`](../../packages/presentation/ui/src/TimeDisplay.test.ts) and the [settings catalog](../../packages/presentation/ui/src/i18n/en/settings.ts) in `@overworld/ui`.
- [`vehicleTooltip.ts`](../../packages/geography/maps/src/vehicleTooltip.ts) in `@overworld/maps`, and [`vitest.config.mts`](../../vitest.config.mts).
- Issues [#1058](https://github.com/wintermuted/overworld/issues/1058) and [#1059](https://github.com/wintermuted/overworld/issues/1059).
- Pull requests [#1071](https://github.com/wintermuted/overworld/pull/1071), which added the rule, and [#1076](https://github.com/wintermuted/overworld/pull/1076) and [#1077](https://github.com/wintermuted/overworld/pull/1077), which removed the nearby views' own "Pacific" notes. All merged 2026-12-21 UTC and reached `master` through [#1070](https://github.com/wintermuted/overworld/pull/1070) and [#1074](https://github.com/wintermuted/overworld/pull/1074).
