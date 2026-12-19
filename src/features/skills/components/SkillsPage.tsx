import {
    UiSubmoduleCard,
    UiSubmoduleGrid,
} from "@/components/Ui/UiSubmoduleCard/UiSubmoduleCard";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import "./SkillsPage.Styles.scss";

const sections = [
    {
        key: "training",
        icon: "/assets/icons/horecan/icon-horecan-training.png",
    },
    {
        key: "knowledge",
        icon: "/assets/icons/horecan/icon-horecan-knowledge.png",
    },
    {
        key: "practice",
        icon: "/assets/icons/horecan/icon-horecan-practice.png",
    },
] as const;

export function SkillsPage({
    labels,
    basePath,
    locale,
}: {
    labels: Dictionary["skills"];
    basePath: string;
    locale: Locale;
}) {
    return (
        <main className="skills-page" aria-label={labels.title}>
            <UiSubmoduleGrid label={labels.title}>
                {sections.map(({ key, icon }) => {
                    const disabled = key !== "training";
                    return (
                        <UiSubmoduleCard
                            key={key}
                            title={labels[key].title}
                            description={labels[key].description}
                            iconSrc={icon}
                            href={
                                disabled
                                    ? undefined
                                    : `${basePath}/skills/training?lang=${locale}`
                            }
                            disabled={disabled}
                            status={disabled ? labels.comingSoon : undefined}
                            actionLabel={
                                disabled ? labels.disabled : labels.open
                            }
                        />
                    );
                })}
            </UiSubmoduleGrid>
        </main>
    );
}
