import { Input } from "@wintermuted/ui-react";
import React, { Component } from "react";
import { withTranslation, type WithTranslation } from "react-i18next";
/** Props for {@link EditSectionNameInput}. */
interface Props extends WithTranslation {
  /** The section's name when the input is first shown. */
  sectionName: string;
  /** Called on each edit, with the new name. */
  updateBookmarkSectionName: (bookmarkSectionName: string) => void;
}

/** State of {@link EditSectionNameInput}. */
interface State {
  /** The name currently in the input. */
  sectionName: string;
}

/** Shows an input for renaming a bookmark section. */
class EditSectionNameInput extends Component<Props, State> {
  /** Creates the input with `sectionName` filled in. */
  constructor(props) {
    super(props);

    this.state = {
      sectionName: props.sectionName,
    };

    this.onChange = this.onChange.bind(this);
  }

  /**
   * Updates the input with the typed name, then calls
   * `updateBookmarkSectionName`.
   */
  public onChange(e) {
    this.setState(
      {
        sectionName: e.target.value,
      },
      () => {
        this.props.updateBookmarkSectionName(this.state.sectionName);
      },
    );
  }

  /** Renders the name input. */
  public render() {
    return (
      <Input
        type="text"
        value={this.state.sectionName}
        onChange={this.onChange}
        aria-label={this.props.t("bookmarks.sections.name")}
        className="transit-responsive-margin edit-section-name-input"
        style={{ marginBottom: ".5rem" }}
      />
    );
  }
}

/** Shows an input for renaming a bookmark section. */
export default withTranslation()(EditSectionNameInput);
