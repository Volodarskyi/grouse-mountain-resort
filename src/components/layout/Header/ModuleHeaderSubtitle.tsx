"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Props = {
    className: string;
    organizationName?: string;
    organizationHref: string;
    locationName: string;
    locationHref?: string;
};

export function ModuleHeaderSubtitle({
    className,
    organizationName,
    organizationHref,
    locationName,
    locationHref,
}: Props) {
    const containerRef = useRef<HTMLSpanElement>(null);
    const measureRef = useRef<HTMLSpanElement>(null);
    const [locationOnly, setLocationOnly] = useState(false);
    const fullText = organizationName
        ? `${organizationName} / ${locationName}`
        : locationName;

    useEffect(() => {
        const container = containerRef.current;
        const measure = measureRef.current;
        if (!container || !measure) return;
        const mobile = window.matchMedia("(max-width: 640px)");
        let frame = 0;
        function scheduleMeasure() {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                setLocationOnly(
                    mobile.matches &&
                        measure!.scrollWidth > container!.clientWidth,
                );
            });
        }
        const observer = new ResizeObserver(scheduleMeasure);
        observer.observe(container);
        observer.observe(measure);
        mobile.addEventListener("change", scheduleMeasure);
        scheduleMeasure();
        return () => {
            observer.disconnect();
            mobile.removeEventListener("change", scheduleMeasure);
            cancelAnimationFrame(frame);
        };
    }, [fullText]);

    return (
        <span
            ref={containerRef}
            className={className}
            title={fullText}
            style={{ display: "block", position: "relative" }}
        >
            <span
                ref={measureRef}
                aria-hidden="true"
                style={{
                    position: "absolute",
                    visibility: "hidden",
                    width: "max-content",
                    whiteSpace: "nowrap",
                    pointerEvents: "none",
                }}
            >
                {fullText}
            </span>
            {!locationOnly && organizationName && (
                <>
                    <Link href={organizationHref}>{organizationName}</Link>
                    <span> / </span>
                </>
            )}
            {locationHref ? (
                <Link href={locationHref}>{locationName}</Link>
            ) : (
                locationName
            )}
        </span>
    );
}
