import {
    UiSubmoduleCard,
    UiSubmoduleGrid,
} from "@/components/Ui/UiSubmoduleCard/UiSubmoduleCard";
import "./OrdersHomePage.Styles.scss";

type OrdersHomePageProps = { baseHref: string };

const orderModules = [
    {
        title: "Make Order",
        description: "Create orders from the restaurant menu.",
        icon: "/assets/icons/horecan/icon-horecan-pos.png",
        status: "",
        href: "make",
        disabled: false,
    },
    {
        title: "Prepare Order",
        description: "Front Desk, Kitchen, Bar, and Expo production board.",
        icon: "/assets/icons/horecan/icon-horecan-prepare-order.png",
        status: "",
        href: "prepare",
        disabled: false,
    },
    {
        title: "Public",
        description: "Guest phone ordering will be added later.",
        icon: "/assets/icons/horecan/icon-horecan-public.png",
        status: "Coming soon",
        href: "",
        disabled: true,
    },
] as const;

export function OrdersHomePage({ baseHref }: OrdersHomePageProps) {
    return (
        <main className="orders-home-page">
            <UiSubmoduleGrid label="Order tools">
                {orderModules.map((module) => (
                    <UiSubmoduleCard
                        key={module.title}
                        title={module.title}
                        description={module.description}
                        iconSrc={module.icon}
                        status={module.status}
                        href={
                            module.disabled
                                ? undefined
                                : `${baseHref}/${module.href}`
                        }
                        disabled={module.disabled}
                        actionLabel={module.disabled ? "Disabled" : "Open"}
                    />
                ))}
            </UiSubmoduleGrid>
        </main>
    );
}
