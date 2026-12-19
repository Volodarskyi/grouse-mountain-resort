import { expect, it } from "vitest";
import { readModuleSettingsJson } from "./moduleSettingsHttp";
const request = (body: string, type = "application/json") =>
    new Request("https://example.com/api/owner/modules/skills", {
        method: "PATCH",
        headers: { "Content-Type": type },
        body,
    });
it("accepts descriptions larger than the small catalog input limit", async () => {
    const data = { description: "é".repeat(6000) };
    expect(await readModuleSettingsJson(request(JSON.stringify(data)))).toEqual(
        data,
    );
});
it("rejects oversized, malformed and non-JSON bodies", async () => {
    await expect(
        readModuleSettingsJson(
            request(JSON.stringify({ description: "x".repeat(65536) })),
        ),
    ).rejects.toMatchObject({ status: 413 });
    await expect(readModuleSettingsJson(request("{"))).rejects.toMatchObject({
        status: 400,
    });
    await expect(
        readModuleSettingsJson(request("{}", "text/plain")),
    ).rejects.toMatchObject({ status: 400 });
});
