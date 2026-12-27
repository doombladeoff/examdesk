import { expect, it } from "vitest";
import { statusDelay } from "./status-delay";

it("asks more often before the start than during and after the exam", () => {
    expect(statusDelay({ active: false, wasActive: false, failed: false })).toBe(10_000);
    expect(statusDelay({ active: true, wasActive: true, failed: false })).toBe(20_000);
    expect(statusDelay({ active: false, wasActive: true, failed: false })).toBe(60_000);
});

it("retries soon when the connection fails", () => {
    expect(statusDelay({ active: true, wasActive: true, failed: true })).toBe(5_000);
});
