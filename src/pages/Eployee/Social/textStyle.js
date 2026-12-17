// Social platforms take plain text only, so bold and italic are Unicode sans-serif letters.
const STYLES = {
      bold: [["A", "Z", 0x1d5d4], ["a", "z", 0x1d5ee], ["0", "9", 0x1d7ec]],
      italic: [["A", "Z", 0x1d608], ["a", "z", 0x1d622]],
}

const styled = (style, char) => {
      const range = STYLES[style].find(([from, to]) => char >= from && char <= to)
      return range ? String.fromCodePoint(range[2] + char.charCodeAt(0) - range[0].charCodeAt(0)) : char
}

const isStyled = (char) => char.codePointAt(0) >= 0x1d400 && char.codePointAt(0) <= 0x1d7ff
const plain = (text) => [...text].map((c) => (isStyled(c) ? c.normalize("NFKC") : c)).join("")

// Applies the style, or removes it when the text already has it.
export const toggleStyle = (style, text) => {
      const base = plain(text)
      const next = [...base].map((c) => styled(style, c)).join("")
      return next === text ? base : next
}

export const toggleBullets = (block) => {
      const lines = block.split("\n")
      const all = lines.every((line) => line.startsWith("• "))
      return lines.map((line) => (all ? line.slice(2) : line.startsWith("• ") ? line : `• ${line}`)).join("\n")
}
