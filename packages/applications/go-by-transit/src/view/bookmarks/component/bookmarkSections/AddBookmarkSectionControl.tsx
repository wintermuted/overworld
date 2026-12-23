import { Button, FieldGroup, Input } from "@wintermuted/ui-react";
import { isEmpty } from "lodash";
import React, { Component } from "react";
import { withTranslation, type WithTranslation } from "react-i18next";
import "./AddBookmarkSectionControl.css";

/** Props for {@link AddBookmarkSectionControl}. */
interface Props extends WithTranslation {
  /** Called when the user edits the section name, with the new name. */
  onSectionNameUpdate: (name: string) => void;
  /** The section name to show in the input. */
  bookmarkSectionName: string;
  /** Called when the user submits the form to create the section. */
  createBookmarkSection: () => void;
}

/** State of {@link AddBookmarkSectionControl}. */
interface State {
  /** The section name currently in the input. */
  bookmarkSectionName: string;
}

/**
 * Shows a form where the user names and creates a new bookmark section. The
 * Create button is disabled while the name is empty.
 */
class AddBookmarkSectionControl extends Component<Props, State> {
  /** Creates the control with the input set to `bookmarkSectionName`. */
  constructor(props) {
    super(props);

    this.state = {
      bookmarkSectionName: props.bookmarkSectionName,
    };

    this.onChange = this.onChange.bind(this);
    this.onClickAddBookmark = this.onClickAddBookmark.bind(this);
  }

  /** Resets the input to the `bookmarkSectionName` prop on each update. */
  public componentWillReceiveProps(nextProps: Readonly<Props>): void {
    this.setState({
      bookmarkSectionName: nextProps.bookmarkSectionName,
    });
  }

  /**
   * Updates the input with the typed name, then calls `onSectionNameUpdate`.
   */
  public onChange(e) {
    const name = e.target.value;

    this.setState(
      {
        bookmarkSectionName: name,
      },
      () => this.props.onSectionNameUpdate(name),
    );
  }

  /**
   * Handles the form submit: stops the page from reloading and calls
   * `createBookmarkSection`.
   */
  public onClickAddBookmark(e) {
    e.stopPropagation();
    e.preventDefault();

    this.props.createBookmarkSection();
  }

  /** Renders the name input and Create button. */
  public render() {
    const { t } = this.props;
    const noTextEntered = isEmpty(this.state.bookmarkSectionName);

    return (
      <div className="add-bookmark-section-control">
        <form
          className="add-bookmark-input-form"
          onSubmit={this.onClickAddBookmark}
        >
          <div className="add-bookmark-name-input-flex-container">
            <div
              className="transit-field-row add-bookmark-name-row"
              style={{ marginBottom: "1rem" }}
            >
              <FieldGroup label={t("bookmarks.sections.newName")}>
                <Input
                  type="text"
                  value={this.state.bookmarkSectionName}
                  onChange={this.onChange}
                  className="add-bookmark-name-input"
                />
              </FieldGroup>
              <Button
                id="button-addon2"
                variant="primary"
                type="submit"
                disabled={noTextEntered}
              >
                {t("bookmarks.sections.create")}
              </Button>
            </div>
          </div>
        </form>
      </div>
    );
  }
}

/**
 * Shows a form where the user names and creates a new bookmark section. The
 * Create button is disabled while the name is empty.
 */
export default withTranslation()(AddBookmarkSectionControl);
