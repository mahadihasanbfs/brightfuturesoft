// Which OpenStreetMap tiles surround a point, and where each sits relative to it (in pixels).
export const tilesAround = ({ lat, lng }, zoom = 16) => {
      const size = 256
      const scale = 2 ** zoom
      const x = ((lng + 180) / 360) * scale
      const rad = (lat * Math.PI) / 180
      const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * scale
      const tiles = []
      for (let tx = Math.floor(x) - 1; tx <= Math.floor(x) + 1; tx += 1) {
            for (let ty = Math.floor(y) - 1; ty <= Math.floor(y) + 1; ty += 1) {
                  tiles.push({ url: `https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`, left: Math.round((tx - x) * size), top: Math.round((ty - y) * size) })
            }
      }
      return tiles
}
