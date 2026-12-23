import {
  TIMER_WINDOW_TEXT_SIZE_LIMITS,
  type UiPreferences,
} from "../schema";

export interface TimerWindowPreferenceLabel {
  title: string;
  description: string;
}

export type TimerWindowPreferenceText = {
  [K in keyof UiPreferences["timerWindow"]]: TimerWindowPreferenceLabel;
};

export const timerWindowPreferenceText: TimerWindowPreferenceText = {
  textSize: {
    title: "Mini timer text size (px)",
    description: `Resize the mini timer countdown text (${TIMER_WINDOW_TEXT_SIZE_LIMITS.min}–${TIMER_WINDOW_TEXT_SIZE_LIMITS.max} px).`,
  },
  resizeToText: {
    title: "Resize window to text",
    description: "Make the mini timer window automatically fit the timer text. When off, the window is sized once on open and extra text is clipped.",
  },
  backgroundColor: {
    title: "Mini timer background color",
    description: "Choose the background color for the mini timer window.",
  },
  fontColor: {
    title: "Mini timer font color",
    description: "Choose the text color for the mini timer countdown.",
  },
};
