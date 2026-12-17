import test from "node:test"
import assert from "node:assert"
import { junkReason, statusOf, whatsappLink } from "./contactUtils.js"

const c = (id, text, extra = {}) => ({ _id: id, text, email_or_phone: "a@b.com", ...extra })

test("junk suggestions", () => {
      const list = [c("1", "I need a website for my shop"), c("2", "I need a website for my shop")]
      assert.strictEqual(junkReason(list[0], list), null)
      assert.strictEqual(junkReason(list[1], list), "Sent more than once")
      assert.strictEqual(junkReason(c("3", "hi"), []), "Almost empty message")
      assert.strictEqual(junkReason(c("4", "Best casino offers for you"), []), "Looks like an advertisement")
      assert.strictEqual(junkReason(c("5", "hi", { status: "contacted" }), []), null)
})

test("status and WhatsApp link", () => {
      assert.strictEqual(statusOf({ status: "weird" }), "pending")
      assert.strictEqual(whatsappLink("01712-345678"), "https://wa.me/8801712345678")
      assert.strictEqual(whatsappLink("123"), null)
})
