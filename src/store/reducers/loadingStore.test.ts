import { describe, expect, it } from "vitest";
import { LoadingStore } from "./loadingStore";

describe("global loading ownership", () => {
    it("keeps overlapping operations active until each releases its own token", () => {
        const store = new LoadingStore();
        const first = store.begin("First");
        const second = store.begin("Second");
        expect(store.isLoading).toBe(true);
        expect(store.label).toBe("Second");
        first();
        first();
        expect(store.isLoading).toBe(true);
        expect(store.label).toBe("Second");
        second();
        expect(store.isLoading).toBe(false);
        expect(store.label).toBe("");
    });

    it("restores the previous label if the most recent operation finishes first", () => {
        const store = new LoadingStore();
        const first = store.begin("First");
        const second = store.begin("Second");
        second();
        expect(store.label).toBe("First");
        first();
    });

    it("clears busy state after success, failure or synchronous exceptions", async () => {
        const store = new LoadingStore();
        expect(await store.run("Loading", async () => 42)).toBe(42);
        expect(store.isLoading).toBe(false);
        await expect(
            store.run("Loading", async () => {
                throw new Error("Network");
            }),
        ).rejects.toThrow("Network");
        expect(store.isLoading).toBe(false);
        await expect(
            store.run("Loading", () => {
                throw new Error("Sync");
            }),
        ).rejects.toThrow("Sync");
        expect(store.isLoading).toBe(false);
    });
});
