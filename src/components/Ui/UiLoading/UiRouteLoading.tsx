"use client";

import { useEffect } from "react";
import { useStores } from "@/store/hooks/useStores";
import { getDictionary } from "@/i18n/getDictionary";

export function UiRouteLoading() {
    const { loadingStore } = useStores();
    useEffect(() => {
        const locale =
            new URLSearchParams(window.location.search).get("lang") === "fr"
                ? "fr"
                : "en";
        return loadingStore.begin(getDictionary(locale).loading.page);
    }, [loadingStore]);
    return null;
}
