import Image from "next/image";
import "./UiIcon.Styles.scss";

type UiIconProps = {
    src: string;
    className?: string;
    label?: string;
    preserveColors?: boolean;
    sizes?: string;
};

/** One renderer for application icons. The parent control owns its action label. */
export function UiIcon({
    src,
    className = "",
    label,
    preserveColors = false,
    sizes = "32px",
}: UiIconProps) {
    const image = `url(${JSON.stringify(src)})`;
    return (
        <span
            className={[
                "ui-icon",
                preserveColors ? "ui-icon--original" : "",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
            style={
                preserveColors
                    ? undefined
                    : { maskImage: image, WebkitMaskImage: image }
            }
            aria-hidden={label ? undefined : true}
            role={label ? "img" : undefined}
            aria-label={label}
        >
            {preserveColors && <Image src={src} alt="" fill sizes={sizes} />}
        </span>
    );
}
