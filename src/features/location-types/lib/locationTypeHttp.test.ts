import { describe, expect, it } from "vitest";
import { readLocationTypeJson } from "./locationTypeHttp";

function request(body: string, contentType = "application/json") {
    return new Request("https://app.example.com/api/owner/location-types", {
        method: "POST",
        headers: { "content-type": contentType },
        body,
    });
}

describe("location type request body", () => {
    it("reads an SVG payload larger than the auth JSON body limit", async () => {
        const input = {
            name: "Cafe",
            iconSvg: "<svg>" + " ".repeat(12000) + "</svg>",
        };
        expect(
            await readLocationTypeJson(request(JSON.stringify(input))),
        ).toEqual(input);
    });
    it("rejects malformed JSON, wrong content types and oversized bodies", async () => {
        await expect(readLocationTypeJson(request("{"))).rejects.toMatchObject({
            status: 400,
        });
        await expect(
            readLocationTypeJson(request("{}", "text/plain")),
        ).rejects.toMatchObject({ status: 400 });
        await expect(
            readLocationTypeJson(request('"' + " ".repeat(1600000) + '"')),
        ).rejects.toMatchObject({ status: 413 });
    });
});
