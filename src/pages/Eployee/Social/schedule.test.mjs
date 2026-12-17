import test from "node:test"
import assert from "node:assert"
import { TIMES, monthCells, presets, toValue } from "./schedule.js"

test("presets are always in the future", () => {
      const late = new Date(2026, 11, 31, 22, 3)
      const list = presets(late)
      assert.ok(list.every(([, d]) => d > late))
      assert.ok(!list.some(([label]) => label === "Tonight"))
      assert.strictEqual(toValue(list[1][1]), "2027-01-01T09:00")
})

test("month grid and time list", () => {
      const cells = monthCells(2026, 11) // December 2026 starts on a Tuesday
      assert.strictEqual(cells.filter((c) => !c).length, 2)
      assert.strictEqual(cells.length, 33)
      assert.deepStrictEqual([TIMES[0], TIMES[19], TIMES.at(-1)], ["00:00", "09:30", "23:30"])
})
