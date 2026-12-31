import { expect, it } from "vitest";
import { formatPlace, readLoginSource } from "./login-source";

const read = (values: Record<string, string>) => readLoginSource(new Headers(values));
const agent = (value: string) => {
    const { browser, system } = read({ "user-agent": value });
    return `${browser} ${system}`;
};

it("recognizes the browser and the device", () => {
    const chrome = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
    expect(agent(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome}`)).toBe("Chrome Windows");
    expect(agent(`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${chrome} Edg/140.0.0.0`)).toBe("Edge Windows");
    expect(agent(`Mozilla/5.0 (Linux; Android 10; K) ${chrome}`)).toBe("Chrome Android");
    expect(agent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")).toBe("Safari iPhone");
    expect(agent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1")).toBe("Chrome iPhone");
    expect(agent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:140.0) Gecko/20100101 Firefox/140.0")).toBe("Firefox macOS");
    expect(agent("curl/8")).toBe(" ");
});

it("reads the address and the place", () => {
    expect(read({ "x-forwarded-for": "203.0.113.7, 10.0.0.1", "x-vercel-ip-city": "Bila%20Tserkva", "x-vercel-ip-country": "UA" }))
        .toMatchObject({ ip: "203.0.113.7", city: "Bila Tserkva", country: "UA" });
    expect(read({ "x-real-ip": "::ffff:127.0.0.1", "x-vercel-ip-city": "%E0%A4%A", "x-vercel-ip-country": "<b>" }))
        .toMatchObject({ ip: "127.0.0.1", city: "%E0%A4%A", country: "" });
    expect(read({})).toEqual({ browser: "", system: "", ip: "", city: "", country: "" });
});

it("names the place in the language of the site", () => {
    expect(formatPlace({ city: "Kharkiv", country: "UA" }, "uk")).toBe("Kharkiv, Україна");
    expect(formatPlace({ city: "", country: "UA" }, "en")).toBe("Ukraine");
    expect(formatPlace({ city: "", country: "" }, "uk")).toBe("");
});
