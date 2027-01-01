import { expect, it } from "vitest";
import { addDevice, readDevices, type StoredDevice } from "./devices";

const device = (id: string, browser = "Chrome", system = "Windows"): StoredDevice => ({ id, browser, system, ip: "1.1.1.1", at: "2027-01-01T10:00:00.000Z" });

it("adds each browser once", () => {
    expect(addDevice([], device("a"))).toEqual([device("a")]);
    expect(addDevice([device("a")], device("a", "Edge"))).toBeNull();
    expect(addDevice([device("a")], device("b"))).toEqual([device("a"), device("b")]);
});

it("compares the browser and the system when there is no mark", () => {
    expect(addDevice([device("")], device(""))).toBeNull();
    expect(addDevice([device("a")], device(""))).toBeNull();
    expect(addDevice([device("")], device("", "Safari", "iPhone"))).toHaveLength(2);
});

it("does not take a second device for the one that got its mark later", () => {
    const marked = addDevice([device("")], device("a"));
    expect(marked).toEqual([device("a")]);
    expect(addDevice(marked!, device("b"))).toHaveLength(2);
    expect(addDevice([device(""), device("a")], device("a"))).toBeNull();
});

it("stops at the limit", () => {
    const many = ["a", "b", "c", "d", "e"].map(id => device(id));
    expect(addDevice(many, device("f"))).toBeNull();
});

it("reads old and broken records and hides the mark", () => {
    expect(readDevices(undefined)).toEqual([]);
    expect(readDevices([null, { id: "secret", browser: "Chrome", ip: 5 }])).toEqual([
        { browser: "", system: "", ip: "", at: "" },
        { browser: "Chrome", system: "", ip: "", at: "" },
    ]);
});
