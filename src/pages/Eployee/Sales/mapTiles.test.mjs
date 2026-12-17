import test from "node:test"
import assert from "node:assert"
import { tilesAround } from "./mapTiles.js"

test("tiles cover at least 256px each side of the point", () => {
      const tiles = tilesAround({ lat: 23.8103, lng: 90.4125 })
      assert.strictEqual(tiles.length, 9)
      assert.ok(Math.min(...tiles.map((t) => t.left)) <= -256 && Math.max(...tiles.map((t) => t.left + 256)) >= 256)
      assert.ok(tiles.some((t) => t.left <= 0 && t.left + 256 > 0 && t.top <= 0 && t.top + 256 > 0))
      assert.match(tiles[4].url, /\/16\/49\d{3}\/28\d{3}\.png$/)
})
