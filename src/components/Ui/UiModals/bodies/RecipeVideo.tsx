import type { ModalPropsMap } from "@/store/reducers/modalStore";

export default function RecipeVideo({
    videoUrl,
    title,
}: ModalPropsMap["RECIPE_VIDEO"]) {
    if (
        !/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}$/.test(
            videoUrl,
        )
    )
        return null;
    return (
        <iframe
            src={videoUrl}
            title={title}
            style={{
                width: "100%",
                aspectRatio: "16 / 9",
                border: 0,
                display: "block",
            }}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
        />
    );
}
