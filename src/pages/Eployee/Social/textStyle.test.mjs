import test from "node:test"
import assert from "node:assert"
import { toggleStyle, toggleBullets } from "./textStyle.js"

test("bold and italic toggle on and off, other scripts untouched", () => {
      assert.strictEqual(toggleStyle("bold", "Ab1 বাং"), "𝗔𝗯𝟭 বাং")
      assert.strictEqual(toggleStyle("bold", "𝗔𝗯𝟭 বাং"), "Ab1 বাং")
      assert.strictEqual(toggleStyle("italic", "𝗔b"), "𝘈𝘣")
})

test("bullets toggle on every line", () => {
      assert.strictEqual(toggleBullets("a\n• b"), "• a\n• b")
      assert.strictEqual(toggleBullets("• a\n• b"), "a\nb")
})
