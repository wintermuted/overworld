import {
  BLUE_LINE_NUMBER,
  GREEN_LINE_NUMBER,
  ORANGE_LINE_NUMBER,
  RED_LINE_NUMBER,
  YELLOW_LINE_NUMBER,
} from "../../../api/trimet/constants";

/** The service schedule for one direction of a line on one kind of day. */
export interface DirectionSchedule {
  /** The direction's ID. */
  id: number;
  /** The first and last service times, as `h:mm` clock times. */
  serviceRange: string[];
  /**
   * The periods of the day and how often trains run in each. `frequency` is
   * in minutes and `timeFrame` is a start and end `h:mm` clock time.
   */
  detailTimeFrames: Array<{
    frequency: number;
    timeFrame: string[];
  }>;
}

/** The service schedule for one kind of day. */
export interface DaySchedule {
  /** The schedule for each direction of the line. */
  directions: DirectionSchedule[];
}

/** A line's service schedules. */
export interface LineSchedule {
  /** The weekday, Saturday and Sunday schedules, where known. */
  regular?: {
    monFri?: DaySchedule;
    saturday?: DaySchedule;
    sunday?: DaySchedule;
  };
  /** Holiday schedules. Not filled in for any line yet. */
  holidays?: Record<string, unknown>;
}

/** Service information for a line. */
export interface LineScheduleInfo {
  /** Whether the line is a TriMet Frequent Service line. */
  frequentService: boolean;
  /** Whether the line runs 24 hours a day. */
  twentyFourHourService: boolean;
  /** The line's schedules, where known. */
  schedules?: LineSchedule;
}

/** Service information for each line, by TriMet route number. */
export interface ScheduleDictionary {
  /** The service information for a route number. */
  [lineNumber: number]: LineScheduleInfo;
}

/** Service information for the MAX light rail lines, by route number. */
export const maxLightRail: ScheduleDictionary = {
  [BLUE_LINE_NUMBER]: {
    frequentService: true,
    schedules: {
      regular: {
        monFri: {
          directions: [
            {
              detailTimeFrames: [
                {
                  frequency: 20,
                  timeFrame: ["5:30", "10:00"],
                },
                {
                  frequency: 10,
                  timeFrame: ["10:00", "7:00"],
                },
                {
                  frequency: 20,
                  timeFrame: ["7:00", "11:30"],
                },
              ],
              id: 1,
              serviceRange: ["5:30", "11:30"],
            },
          ],
        },
        saturday: {
          directions: [
            {
              detailTimeFrames: [
                {
                  frequency: 20,
                  timeFrame: ["7:30", "10:00"],
                },
                {
                  frequency: 15,
                  timeFrame: ["10:00", "7:00"],
                },
                {
                  frequency: 20,
                  timeFrame: ["7:00", "11:30"],
                },
              ],
              id: 1,
              serviceRange: ["7:30", "11:30"],
            },
          ],
        },
        sunday: {
          directions: [
            {
              detailTimeFrames: [
                {
                  frequency: 20,
                  timeFrame: ["7:30", "10:00"],
                },
                {
                  frequency: 15,
                  timeFrame: ["10:00", "7:00"],
                },
                {
                  frequency: 20,
                  timeFrame: ["7:00", "11:30"],
                },
              ],
              id: 1,
              serviceRange: ["7:30", "11:30"],
            },
          ],
        },
      },
    },
    twentyFourHourService: false,
  },
  [RED_LINE_NUMBER]: {
    frequentService: true,
    schedules: {},
    twentyFourHourService: false,
  },
  [GREEN_LINE_NUMBER]: {
    frequentService: true,
    schedules: {},
    twentyFourHourService: false,
  },
  [YELLOW_LINE_NUMBER]: {
    frequentService: true,
    schedules: {},
    twentyFourHourService: false,
  },
  [ORANGE_LINE_NUMBER]: {
    frequentService: true,
    schedules: {},
    twentyFourHourService: false,
  },
};
