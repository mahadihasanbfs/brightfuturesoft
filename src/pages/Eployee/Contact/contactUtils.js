// "pending" is the value the website stores for a new message.
export const STATUSES = [
      { id: "pending", label: "New" },
      { id: "in_progress", label: "In progress" },
      { id: "contacted", label: "Contacted" },
      { id: "closed", label: "Closed" },
      { id: "junk", label: "Junk" },
]

export const statusOf = (contact) => (STATUSES.some((s) => s.id === contact.status) ? contact.status : "pending")

export const isEmail = (value = "") => value.includes("@")

// A local Bangladeshi number (01...) needs the country code for WhatsApp.
export const whatsappLink = (value = "") => {
      const digits = value.replace(/\D/g, "")
      if (digits.length < 10) return null
      return `https://wa.me/${digits.startsWith("01") ? `88${digits}` : digits}`
}

const SPAM = /\b(crypto|casino|forex|betting|viagra|backlinks?|guest post|payday loan|first page of google)\b/i

// Why a new message looks like junk, or null. A suggestion only: a person decides.
// `list` holds every contact with its plain `text`, newest first.
export const junkReason = (contact, list) => {
      if (statusOf(contact) !== "pending") return null
      const same = list.find((c) => c.email_or_phone === contact.email_or_phone && c.text === contact.text)
      if (same && same._id !== contact._id) return "Sent more than once"
      if (SPAM.test(contact.text)) return "Looks like an advertisement"
      if ((contact.text.match(/https?:\/\/|www\./gi) || []).length >= 2) return "Contains several links"
      if (contact.text.replace(/\s/g, "").length < 10) return "Almost empty message"
      return null
}
