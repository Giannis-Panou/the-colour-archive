/*
 * Tests for drop counts: dots, commas, what's refused, and totals that add up.
 */

import { describe, expect, it } from "vitest";
import { cleanDrops, totalDrops } from "./drops";

describe("cleanDrops", () => {
  it.each([["1", "1"], ["0.5", "0.5"], ["0,5", "0.5"], [".5", "0.5"], ["2.", "2"], ["1.50", "1.5"], [" 0.25 ", "0.25"], ["12", "12"]])("reads %j as %s", (text, saved) => {
    expect(cleanDrops(text)).toBe(saved);
  });

  it.each(["", "0", "0.0", "-1", "abc", ".", "1.2.3", "1,2,3", "0.125", "1e3"])("refuses %j", (text) => {
    expect(cleanDrops(text)).toBeNull();
  });
});

describe("totalDrops", () => {
  it("adds decimals without rounding noise, and skips anything that isn't a number", () => {
    expect(totalDrops([{ drops: "0.1" }, { drops: "0.2" }])).toBe(0.3);
    expect(totalDrops([{ drops: "2" }, { drops: "0.5" }, { drops: "some" }])).toBe(2.5);
  });
});
