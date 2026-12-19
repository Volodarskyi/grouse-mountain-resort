import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import "./UiLoading.Styles.scss";

/** Decorative visual; the busy region or button owns the accessible state. */
export function UiSpinner() {
    return (
        <UiIcon src="/assets/icons/icon-spinner.svg" className="ui-spinner" />
    );
}
