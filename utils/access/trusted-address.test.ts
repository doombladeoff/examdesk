import { expect, it } from "vitest";
import { domainOf, isDomain, isPublicDomain, readAddress } from "./trusted-address";

it.each([
    [" Name@Khnu.UA ", "name@khnu.ua"],
    ["@khnu.ua", "@khnu.ua"],
    ["Student.Khnu.ua", "@student.khnu.ua"],
    ["xn--80ak6aa.ua", "@xn--80ak6aa.ua"],
    ["khnu", null],
    ["@", null],
    ["", null],
    [undefined, null],
    ["@@khnu.ua", null],
    ["khnu..ua", null],
    ["-khnu.ua", null],
    ["khnu.ua/x", null],
    ["https://khnu.ua", null],
    ["two words.ua", null],
    ["a".repeat(260) + ".ua", null],
])("reads %s", (value, expected) => {
    expect(readAddress(value)).toBe(expected);
});

it("tells a domain from an email", () => {
    expect(isDomain("@khnu.ua")).toBe(true);
    expect(isDomain("name@khnu.ua")).toBe(false);
    expect(domainOf("name@khnu.ua")).toBe("@khnu.ua");
});

it("knows the domains anyone can have an email on", () => {
    expect(isPublicDomain("@gmail.com")).toBe(true);
    expect(isPublicDomain("@khnu.ua")).toBe(false);
});
