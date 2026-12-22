/**
 * The English text for searchable selects: their placeholder, menu notices,
 * remove buttons and screen reader announcements.
 */
const select = {
  placeholder: "Select...",
  noOptions: "No options",
  loading: "Loading...",
  results_one: "{{count, number}} result available",
  results_other: "{{count, number}} results available",
  remove: "Remove {{label}}",
  aria: {
    guidanceMenu:
      "Use Up and Down to choose options, press Enter to select the currently focused option, press Escape to exit the menu.",
    guidanceMenuTab:
      "Use Up and Down to choose options, press Enter to select the currently focused option, press Escape to exit the menu, press Tab to select the option and exit the menu.",
    guidanceInput:
      "Select is focused, type to refine list, press Down to open the menu.",
    guidanceInputMulti:
      "Select is focused, type to refine list, press Down to open the menu, press Left to focus selected values.",
    guidanceValue:
      "Use left and right to toggle between focused values, press Backspace to remove the currently focused value.",
    deselected: "option {{label}}, deselected.",
    cleared: "All selected options have been cleared.",
    selectedInitially_one: "option {{labels}}, selected.",
    selectedInitially_other: "options {{labels}}, selected.",
    selected: "option {{label}}, selected.",
    disabled: "option {{label}} is disabled. Select another option.",
    focusedValue:
      "value {{label}} focused, {{index, number}} of {{total, number}}.",
    focused: "{{label}}, {{index, number}} of {{total, number}}.",
    focusedSelected:
      "{{label}} selected, {{index, number}} of {{total, number}}.",
    focusedDisabled:
      "{{label}} disabled, {{index, number}} of {{total, number}}.",
    focusedSelectedDisabled:
      "{{label}} selected disabled, {{index, number}} of {{total, number}}.",
    filtered: "{{results}} for search term {{term}}.",
    unfiltered: "{{results}}.",
  },
};

export default select;
