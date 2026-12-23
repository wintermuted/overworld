import type { ComponentPropsWithoutRef } from "react";
import "./UserText.css";

/** Props for {@link UserText}: a `span`'s, except `dir` and `translate`, which it sets itself. */
type UserTextProps = Omit<
  ComponentPropsWithoutRef<"span">,
  "dir" | "translate"
>;

/**
 * Shows text from data, such as a TriMet stop or route name or the user's own
 * collection name, which can be in any script. Translation tools leave it as
 * it is, and it takes its direction from its own text instead of the page's.
 * So a Latin name on a right-to-left page, or an Arabic name on a
 * left-to-right one, reads in its own order and, when an ellipsis cuts it off,
 * keeps its start. It still lines up with its surroundings, as `.user-text` in
 * `UserText.css` sets out.
 */
export function UserText({ className, ...props }: UserTextProps) {
  return (
    <span
      {...props}
      className={className ? `user-text ${className}` : "user-text"}
      dir="auto"
      translate="no"
    />
  );
}
