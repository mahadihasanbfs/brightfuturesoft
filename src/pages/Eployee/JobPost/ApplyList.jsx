"use client"

import React, { useEffect, useState } from "react"
import { Modal, confirm } from "../Invoice/ui"
import { DateField, Dropdown, TextField, TimeField } from "../Sales/fields"
import "./ApplyList.css"
import PdfPages from "./PdfPages"
import { useQuery } from "@tanstack/react-query"
import { useLocation } from "react-router-dom"
import { ArrowLeft, Briefcase, CalendarClock, Check, Clock, MoreVertical, Search, Trash2, Copy, Download, ExternalLink, FileText, Loader2, Mail, Phone, Star, Wallet, X } from "lucide-react"
import { isNativeApp } from "../../../nativeApp"
import { base_url } from "../../../layout/Title"
import "./ApplicationDetails.css"

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100, 500]


const Toast = ({ message, type, onClose }) => {
      useEffect(() => {
            const timer = setTimeout(onClose, 4000)
            return () => clearTimeout(timer)
      }, [onClose])

      const bgColor =
            type === "success"
                  ? "bg-green-500 border-green-500"
                  : type === "error"
                        ? "bg-red-500 border-red-500"
                        : "bg-blue-500 border-blue-500"

      const icon = type === "success" ? "✓" : type === "error" ? "✕" : "ℹ"

      return (
            <div
                  className={`fixed top-4 right-4 z-[100] ${bgColor} border border-gray-500 rounded-lg px-4 py-3 shadow-2xl flex items-center gap-3 min-w-[320px] animate-slide-in`}
            >
                  <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-lg font-bold ${type === "success"
                              ? "bg-green-500 text-success-bg"
                              : type === "error"
                                    ? "bg-danger text-danger-bg"
                                    : "bg-info text-info-bg"
                              }`}
                  >
                        {icon}
                  </div>
                  <p className="text-foreground text-sm flex-1">{message}</p>
                  <button
                        onClick={onClose}
                        className="text-muted hover:text-foreground transition-colors"
                  >
                        <svg
                              className="w-4 h-4"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                        >
                              <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                              />
                        </svg>
                  </button>
            </div>
      )
}

const STATUSES = [["all", "All Status"], ["shortlisted", "Shortlisted"], ["pending", "Pending Review"], ["rejected", "Rejected"], ["interview", "Interview Scheduled"]]

const ROW_ACTIONS = [
      { value: "shortlisted", label: "Mark shortlisted", color: "#22a55a", icon: <Check size={19} /> },
      { value: "interview", label: "Mark interview scheduled", color: "#4c8df6", icon: <CalendarClock size={19} /> },
      { value: "pending", label: "Mark pending review", color: "#e8a33d", icon: <Clock size={19} /> },
      { value: "rejected", label: "Mark rejected", color: "#e5534b", icon: <X size={19} /> },
      { value: "delete", label: "Delete application", color: "#e5534b", icon: <Trash2 size={19} />, danger: true },
]

const Apply_List = () => {
      const location = useLocation()
      const [show, set_show] = useState(null)
      const [resume, setResume] = useState(null)
      const [selectedApplications, setSelectedApplications] = useState([])
      const [sort, setSort] = useState("newest")
      const [filterStatus, setFilterStatus] = useState("all")
      const [searchQuery, setSearchQuery] = useState("")
      const [showEmailModal, setShowEmailModal] = useState(false)
      const [emailType, setEmailType] = useState("")
      const [showInterviewModal, setShowInterviewModal] = useState(false)
      const [interviewData, setInterviewData] = useState({
            time: "",
            meetLink: "",
            date: ""
      })
      const [currentPage, setCurrentPage] = useState(1)
      const [pageSize, setPageSize] = useState(10)
      const [toast, setToast] = useState(null)

      const showToast = (message, type) => {
            setToast({ message, type })
      }

      const { data: job_data = [], refetch, isLoading } = useQuery({
            queryKey: ["job_apply", location.search],
            queryFn: async () => {
                  const res = await fetch(
                        `${base_url}/job-post/get-job-apply${location.search}`,
                        {
                              headers: {
                                    "content-type": "application/json",
                                    author: "bright_future_soft",
                              Authorization: `Bearer ${localStorage.getItem("token")}`
                              },
                              method: "GET"
                        }
                  )
                  const data = await res.json()
                  return data.data
            }
      })

      const remove = async (job) => {
            if (!(await confirm(`The application from ${job.full_name} will be removed permanently.`, "Delete"))) return
            try {
                  const res = await fetch(
                        `${base_url}/job-post/delete-job-apply?job_apply_id=${job._id}`,
                        {
                              headers: {
                                    "content-type": "application/json",
                                    author: "bright_future_soft",
                                    Authorization: `Bearer ${localStorage.getItem("token")}`
                              },
                              method: "DELETE"
                        }
                  )
                  const data = await res.json()
                  showToast(data.message, data.success ? "success" : "error")
                  if (data.success) {
                        setSelectedApplications(prev => prev.filter(id => id !== job._id))
                        refetch()
                  }
            } catch (err) {
                  showToast(err.message, "error")
            }
      }

      const bulk_update_status = async (ids, status) => {
            const results = []
            for (const id of ids) {
                  try {
                        const res = await fetch(
                              `${base_url}/job-post/update-job-apply?job_apply_id=${id}`,
                              {
                                    headers: {
                                          "content-type": "application/json",
                                          author: "bright_future_soft",
                              Authorization: `Bearer ${localStorage.getItem("token")}`
                                    },
                                    method: "PUT",
                                    body: JSON.stringify({ status })
                              }
                        )
                        const data = await res.json()
                        results.push({ id, ...data })
                  } catch (err) {
                        results.push({
                              id,
                              success: false,
                              message: err?.message || "Network error"
                        })
                  }
            }
            return results
      }

      const shortlist_status = async (id, status) => {
            const res = await fetch(
                  `${base_url}/job-post/update-job-apply?job_apply_id=${id}`,
                  {
                        headers: {
                              "content-type": "application/json",
                              author: "bright_future_soft",
                              Authorization: `Bearer ${localStorage.getItem("token")}`
                        },
                        method: "PUT",
                        body: JSON.stringify({ status })
                  }
            )
            const data = await res.json()
            if (data.success) {
                  showToast(data.message, "success")
                  refetch()
            } else {
                  showToast(data.message, "error")
            }
      }

      const jobId = new URLSearchParams(location.search).get("job_post_id")
      const { data: jobTitle = "" } = useQuery({
            queryKey: ["job_title", jobId],
            enabled: Boolean(jobId),
            queryFn: async () => {
                  const res = await fetch(`${base_url}/job-post/get-job-by-id?job_post_id=${encodeURIComponent(jobId)}`)
                  const d = await res.json()
                  return d?.data?.job_position || ""
            }
      })

      const sortedData = React.useMemo(() => {
            const list = [...job_data]
            if (sort === "name") list.sort((a, b) => String(a.full_name).localeCompare(String(b.full_name)))
            else if (sort === "experience") list.sort((a, b) => (parseFloat(b.experience_in_years) || 0) - (parseFloat(a.experience_in_years) || 0))
            else list.reverse() // the server returns the oldest first
            return list
      }, [job_data, sort])

      const filteredData = sortedData.filter(job => {
            if (filterStatus === "all") return true
            if (filterStatus === "shortlisted") return job.status === "shortlisted"
            if (filterStatus === "pending")
                  return !job.status || job.status === "pending"
            if (filterStatus === "rejected") return job.status === "rejected"
            if (filterStatus === "interview") return job.status === "interview"
            return true
      })

      const searchFilter = filteredData.filter(job =>
            Object.values(job).some(value =>
                  String(value)
                        ?.toLowerCase()
                        .includes(searchQuery.toLowerCase())
            )
      )

      const paginatedData = searchFilter.slice(
            (currentPage - 1) * pageSize,
            currentPage * pageSize
      )
      const totalPages = Math.ceil(searchFilter.length / pageSize)

      const handleSelectAll = e => {
            if (e.target.checked)
                  setSelectedApplications(searchFilter.map(job => job._id))
            else setSelectedApplications([])
      }

      const handleSelectApplication = id => {
            setSelectedApplications(prev =>
                  prev.includes(id) ? prev.filter(appId => appId !== id) : [...prev, id]
            )
      }

      const handleSendShortlistEmail = () => {
            if (selectedApplications.length === 0)
                  return showToast("Please select at least one application", "info")
            setEmailType("shortlist")
            setShowEmailModal(true)
      }

      const handleSendRejectEmail = () => {
            if (selectedApplications.length === 0)
                  return showToast("Please select at least one application", "info")
            setEmailType("reject")
            setShowEmailModal(true)
      }

      const handleScheduleInterview = () => {
            if (selectedApplications.length === 0)
                  return showToast("Please select at least one application", "info")
            setShowInterviewModal(true)
      }

      // Applications only store job_post_id, so look the position titles up once per job.
      const loadJobTitles = async (candidates) => {
            const ids = [...new Set(candidates.map((c) => c.job_post_id).filter(Boolean))]
            const titles = {}
            await Promise.all(ids.map(async (id) => {
                  try {
                        const res = await fetch(`${base_url}/job-post/get-job-by-id?job_post_id=${encodeURIComponent(id)}`)
                        const d = await res.json()
                        titles[id] = d?.data?.job_position || ""
                  } catch { titles[id] = "" }
            }))
            return titles
      }

      const sendBulkEmail = async (subject, message, type) => {
            const selectedCandidates = job_data.filter(job =>
                  selectedApplications.includes(job._id)
            )
            const bccEmails = [{ email: "hr@brightfuturesoft.com" }]
            const jobTitles = await loadJobTitles(selectedCandidates)

            let newStatus = null
            if (type === "shortlist") newStatus = "shortlisted"
            if (type === "reject") newStatus = "rejected"
            if (newStatus) {
                  await bulk_update_status(selectedApplications, newStatus)
                  refetch()
            }

            for (const job of selectedCandidates) {
                  const htmlContent = getEmailTemplate({
                        type,
                        candidateName: job.full_name,
                        jobTitle: jobTitles[job.job_post_id],
                        interviewData
                  })
                  try {
                        console.log("hit");
                        await fetch(`${base_url}/mail/send-mail/candidate`, {
                              method: "POST",
                              headers: {
                                    "content-type": "application/json",
                                    author: "bright_future_soft",
                              Authorization: `Bearer ${localStorage.getItem("token")}`
                              },
                              body: JSON.stringify({
                                    sender: {
                                          name: "Bright Future Soft HR",
                                          email: "hr@brightfuturesoft.com"
                                    },
                                    to: [{ email: job.email_address }],
                                    bcc: bccEmails,
                                    subject: subject,
                                    htmlContent,
                                    textContent: message
                              })
                        }).then(res => {
                              console.log(res);
                        })
                  } catch (error) {
                        console.log(error);
                  }
            }

            showToast(
                  `Email sent to ${selectedCandidates.length} candidate(s)`,
                  "success"
            )
            setShowEmailModal(false)
            setSelectedApplications([])
      }

      const scheduleInterview = async () => {
            if (!interviewData.date || !interviewData.time || !interviewData.meetLink) {
                  return showToast("Please fill in all interview details", "info")
            }
            const selectedCandidates = job_data.filter(job =>
                  selectedApplications.includes(job._id)
            )
            await bulk_update_status(selectedApplications, "interview")
            refetch()
            const jobTitles = await loadJobTitles(selectedCandidates)

            for (const job of selectedCandidates) {
                  const htmlContent = getEmailTemplate({
                        type: "interview",
                        candidateName: job.full_name,
                        jobTitle: jobTitles[job.job_post_id],
                        interviewData
                  })
                  try {
                        await fetch(`${base_url}/mail/send-mail/candidate`, {
                              method: "POST",
                              headers: {
                                    "content-type": "application/json",
                                    author: "bright_future_soft",
                              Authorization: `Bearer ${localStorage.getItem("token")}`
                              },
                              body: JSON.stringify({
                                    sender: {
                                          name: "Bright Future Soft HR",
                                          email: "hr@brightfuturesoft.com"
                                    },
                                    to: [{ email: job.email_address }],
                                    bcc: [{ email: "hr@brightfuturesoft.com" }],
                                    subject: "Interview Invitation",
                                    htmlContent,
                                    textContent: `Dear Candidate, You have been invited for an interview. Date: ${interviewData.date}, Time: ${interviewData.time}, Link: ${interviewData.meetLink}`
                              })
                        })

                  } catch (error) {
                        console.log(error);
                  }
            }
            showToast(
                  `Interview scheduled for ${selectedCandidates.length} candidate(s)`,
                  "success"
            )
            setShowInterviewModal(false)
            setInterviewData({ time: "", meetLink: "", date: "" })
            setSelectedApplications([])
      }

      const count = (key) => job_data.filter(job => (job.status || "pending") === key).length
      const allSelected = searchFilter.length > 0 && searchFilter.every(job => selectedApplications.includes(job._id))

      return (
            <div className="al">
                  {toast && (
                        <Toast
                              message={toast.message}
                              type={toast.type}
                              onClose={() => setToast(null)}
                        />
                  )}

                  <button type="button" className="al-back" onClick={() => window.history.back()}><ArrowLeft size={17} /> Back to Job Posts</button>

                  <header className="al-head">
                        <div>
                              <h1>Application Management</h1>
                              <p>{jobTitle ? `${jobTitle} · ` : ""}Review and manage candidate applications</p>
                        </div>
                        <span className="al-total"><i /> {job_data.length} Total Applications</span>
                  </header>

                  <section className="al-panel al-filters">
                        <Dropdown label="Status" value={filterStatus} onChange={v => { setFilterStatus(v); setSelectedApplications([]); setCurrentPage(1) }} options={STATUSES.map(([value, label]) => ({ value, label: `${label} (${value === "all" ? job_data.length : count(value)})` }))} />
                        <span className="al-count">{searchFilter.length} of {job_data.length} applications</span>
                        <label className="al-search">
                              <Search size={18} aria-hidden="true" />
                              <input type="search" aria-label="Search applications" placeholder="Search applications..." value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1) }} />
                        </label>
                        {selectedApplications.length > 0 && (
                              <div className="al-bulk" role="toolbar" aria-label="Actions for selected applications">
                                    <b>{selectedApplications.length} selected</b>
                                    <button type="button" className="al-ok" onClick={handleSendShortlistEmail}><Check size={17} /> Shortlist</button>
                                    <button type="button" className="al-no" onClick={handleSendRejectEmail}><X size={17} /> Reject</button>
                                    <button type="button" className="al-when" onClick={handleScheduleInterview}><CalendarClock size={17} /> Schedule Interview</button>
                              </div>
                        )}
                  </section>

                  <section className="al-panel al-table">
                        {isLoading ? <p className="al-empty"><Loader2 size={24} className="animate-spin" /> Loading applications…</p> : searchFilter.length === 0 ? (
                              <p className="al-empty"><FileText size={34} /><b>No applications found</b>Try adjusting your filters or search query</p>
                        ) : (
                              <>
                                    <div className="al-row al-th">
                                          <input type="checkbox" aria-label="Select all" checked={allSelected} onChange={handleSelectAll} />
                                          <span>#</span>
                                          <button type="button" onClick={() => setSort(sort === "name" ? "newest" : "name")}>Candidate {sort === "name" && "↑"}</button>
                                          <span>Contact</span>
                                          <button type="button" onClick={() => setSort(sort === "experience" ? "newest" : "experience")}>Experience {sort === "experience" && "↓"}</button>
                                          <span>Status</span>
                                          <span>Actions</span>
                                    </div>
                                    {paginatedData.map((job, index) => {
                                          const status = job.status || "pending"
                                          return (
                                                <div key={job._id} className="al-row" data-picked={selectedApplications.includes(job._id) || undefined}>
                                                      <input type="checkbox" aria-label={`Select ${job.full_name}`} checked={selectedApplications.includes(job._id)} onChange={() => handleSelectApplication(job._id)} />
                                                      <span className="al-no-col">{(currentPage - 1) * pageSize + index + 1}</span>
                                                      <strong>{job.full_name}</strong>
                                                      <span className="al-contact"><span>{job.email_address}</span><small>{job.phone_number}</small></span>
                                                      <span className="al-exp"><span>{job.salary_expectation ? `${job.salary_expectation.split(" ")[0]} BDT` : "—"}</span><small>{parseFloat(job.experience_in_years) || 0} Years</small></span>
                                                      <em className={`al-status al-${status}`}>{DETAIL_STATUS[status] || "Pending"}</em>
                                                      <div className="al-actions">
                                                            <button type="button" onClick={() => setResume(job.resume)} disabled={!job.resume}>Resume</button>
                                                            <button type="button" className="al-view" onClick={() => set_show(job)}>View</button>
                                                            <Dropdown className="al-more" label={job.full_name} value="" icon={<MoreVertical size={18} />} onChange={v => (v === "delete" ? remove(job) : shortlist_status(job._id, v))} options={ROW_ACTIONS.filter(o => o.value !== status)} />
                                                      </div>
                                                </div>
                                          )
                                    })}
                                    <footer className="al-pages">
                                          <span>Rows per page:</span>
                                          <Dropdown label="Rows" value={pageSize} onChange={v => { setPageSize(v); setCurrentPage(1) }} options={PAGE_SIZE_OPTIONS.map(n => ({ value: n, label: `${n} per page` }))} />
                                          <span className="al-page">Page {currentPage} of {totalPages || 1}</span>
                                          <button type="button" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>Previous</button>
                                          <button type="button" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(p => p + 1)}>Next</button>
                                    </footer>
                              </>
                        )}
                  </section>

                  {showEmailModal && (
                        <EmailModal
                              emailType={emailType}
                              selectedCount={selectedApplications.length}
                              onClose={() => setShowEmailModal(false)}
                              onSend={(subject, message) => sendBulkEmail(subject, message, emailType)}
                        />
                  )}

                  {showInterviewModal && (
                        <InterviewModal
                              selectedCount={selectedApplications.length}
                              interviewData={interviewData}
                              setInterviewData={setInterviewData}
                              onClose={() => setShowInterviewModal(false)}
                              onSchedule={scheduleInterview}
                        />
                  )}

                  {show && (
                        <ApplicationDetailsModal
                              application={show}
                              onClose={() => set_show(null)}
                              onStatusChange={status => {
                                    shortlist_status(show._id, status)
                                    set_show(null)
                              }}
                              onViewResume={() => setResume(show.resume)}
                        />
                  )}

                  {resume && (
                        <ResumeModal
                              key={resume}
                              resume={resume}
                              name={job_data?.find((a) => a.resume === resume)?.full_name}
                              onClose={() => setResume(null)}
                        />
                  )}
            </div>
      )
}


function EmailModal({ emailType, selectedCount, onClose, onSend }) {
      const [subject, setSubject] = useState(
            emailType === "shortlist"
                  ? "Congratulations! You've been shortlisted"
                  : emailType === "reject"
                        ? "Application Status Update"
                        : "Interview Invitation"
      )
      const [message, setMessage] = useState(
            emailType === "shortlist"
                  ? "Dear Candidate,\n\nWe are pleased to inform you that you have been shortlisted for the next round of our selection process.\n\nBest regards,\nHR Team"
                  : emailType === "reject"
                        ? "Dear Candidate,\n\nThank you for your interest in our company. After careful consideration, we regret to inform you that we will not be moving forward with your application at this time.\n\nWe wish you the best in your job search.\n\nBest regards,\nHR Team"
                        : "Dear Candidate,\n\nYou have been selected for an interview.\n\nBest regards,\nHR Team"
      )
      const [busy, setBusy] = useState(false) // one click, one set of emails
      const title = emailType === "shortlist" ? "Send shortlist email" : emailType === "reject" ? "Send rejection email" : "Send interview email"

      return (
            <Modal title={title} onClose={onClose} className="al-modal">
                  <form className="al-form" onSubmit={async e => { e.preventDefault(); setBusy(true); await onSend(subject, message); setBusy(false) }}>
                        <p className="al-note"><Mail size={16} /> {selectedCount} candidate(s) · BCC hr@brightfuturesoft.com</p>
                        <TextField label="Subject" required value={subject} onChange={e => setSubject(e.target.value)} />
                        <TextField label="Message" multiline rows={8} value={message} onChange={e => setMessage(e.target.value)} />
                        <footer>
                              <button type="button" className="al-plain" onClick={onClose}>Cancel</button>
                              <button type="submit" className="al-primary" disabled={busy}>{busy ? "Sending…" : "Send email"}</button>
                        </footer>
                  </form>
            </Modal>
      )
}

function InterviewModal({
      selectedCount,
      interviewData,
      setInterviewData,
      onClose,
      onSchedule
}) {
      const [busy, setBusy] = useState(false)
      const set = key => value => setInterviewData(prev => ({ ...prev, [key]: value }))

      return (
            <Modal title="Schedule interview" onClose={onClose} className="al-modal">
                  <form className="al-form" onSubmit={async e => { e.preventDefault(); setBusy(true); await onSchedule(); setBusy(false) }}>
                        <p className="al-note"><Mail size={16} /> {selectedCount} candidate(s) will get an invitation</p>
                        <div className="al-two">
                              <DateField label="Interview date" value={interviewData.date} onChange={set("date")} />
                              <TimeField label="Interview time" value={interviewData.time} onChange={set("time")} />
                        </div>
                        <TextField label="Meeting link (Google Meet, Zoom, Teams)" type="url" value={interviewData.meetLink} onChange={e => set("meetLink")(e.target.value)} />
                        <footer>
                              <button type="button" className="al-plain" onClick={onClose}>Cancel</button>
                              <button type="submit" className="al-primary" disabled={busy}>{busy ? "Sending…" : "Schedule"}</button>
                        </footer>
                  </form>
            </Modal>
      )
}

const DETAIL_STATUS = { shortlisted: "Shortlisted", rejected: "Rejected", interview: "Interview" }

function ApplicationDetailsModal({ application, onClose, onStatusChange, onViewResume }) {
      const { full_name, email_address, phone_number, experience_in_years, salary_expectation, why, resume, status } = application
      const state = DETAIL_STATUS[status] ? status : "pending"
      const shortlisted = status === "shortlisted"
      const salary = Number(salary_expectation)
      useEffect(() => {
            const onKey = (e) => e.key === "Escape" && onClose()
            window.addEventListener("keydown", onKey)
            return () => window.removeEventListener("keydown", onKey)
      }, [onClose])

      return (
            <div className="dm-overlay ad-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
                  <div className="dm-panel ad" role="dialog" aria-modal="true" aria-labelledby="ad-name">
                        <header className="ad-head">
                              <span className="ad-avatar" aria-hidden="true">{String(full_name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span>
                              <div className="ad-id">
                                    <h2 id="ad-name">{full_name}</h2>
                                    <p>Job application</p>
                                    <span className={`ad-status ad-${state}`}>{DETAIL_STATUS[status] || "Pending"}</span>
                              </div>
                              <button type="button" className="ad-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
                        </header>

                        <div className="ad-body">
                              <div className="ad-facts">
                                    <div><Briefcase size={18} aria-hidden="true" /><span>Experience</span><strong>{experience_in_years ? `${experience_in_years} years` : "Not given"}</strong></div>
                                    <div><Wallet size={18} aria-hidden="true" /><span>Expected salary</span><strong>{salary_expectation ? `${Number.isFinite(salary) ? salary.toLocaleString("en-IN") : salary_expectation} BDT` : "Not given"}</strong></div>
                              </div>

                              <ul className="ad-contact">
                                    <li>
                                          <Mail size={18} aria-hidden="true" />
                                          <div><span>Email</span><a href={`mailto:${email_address}`}>{email_address}</a></div>
                                          <CopyButton value={email_address} label="Copy email" />
                                    </li>
                                    <li>
                                          <Phone size={18} aria-hidden="true" />
                                          <div><span>Phone</span><a href={`tel:${phone_number}`}>{phone_number}</a></div>
                                          <CopyButton value={phone_number} label="Copy phone number" />
                                    </li>
                              </ul>

                              {why && (
                                    <section className="ad-why">
                                          <h3>Why this applicant applied</h3>
                                          {/* Written by the public: always shown as plain text, never as HTML. */}
                                          <p>{why}</p>
                                    </section>
                              )}
                        </div>

                        <footer className="ad-foot">
                              <button type="button" className="ad-btn ad-plain" onClick={onViewResume} disabled={!resume}><FileText size={17} /> View resume</button>
                              <span className="ad-gap" />
                              <button type="button" className="ad-btn ad-danger" onClick={() => onStatusChange("rejected")} disabled={status === "rejected"}>Reject</button>
                              <button type="button" className={`ad-btn ${shortlisted ? "ad-plain" : "ad-primary"}`} onClick={() => onStatusChange(shortlisted ? "pending" : "shortlisted")}>
                                    <Star size={17} /> {shortlisted ? "Remove shortlist" : "Shortlist"}
                              </button>
                        </footer>
                  </div>
            </div>
      )
}

function CopyButton({ value, label }) {
      const [done, setDone] = useState(false)
      const copy = () => navigator.clipboard.writeText(String(value)).then(() => { setDone(true); setTimeout(() => setDone(false), 1500) })
      return <button type="button" className="ad-copy" onClick={copy} aria-label={done ? "Copied" : label} title={done ? "Copied" : label}>{done ? <Check size={16} /> : <Copy size={16} />}</button>
}

// Reads the first bytes, because the server labels every document as PDF.
const fileKind = (bytes) => {
      const head = String.fromCharCode(...bytes)
      if (head.startsWith("%PDF")) return { kind: "pdf", type: "application/pdf", ext: "pdf" }
      if (head.startsWith("\x89PNG")) return { kind: "image", type: "image/png", ext: "png" }
      if (head.startsWith("\xff\xd8")) return { kind: "image", type: "image/jpeg", ext: "jpg" }
      if (head.startsWith("PK")) return { kind: "word", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ext: "docx" }
      return { kind: "word", type: "application/msword", ext: "doc" }
}

function ResumeModal({ resume, name, onClose }) {
      const [file, setFile] = useState(null) // null while loading
      // The API forbids framing its pages, so the file is downloaded and shown from memory.
      const source = resume.replace(/^https:\/\/sever\.brightfuturesoft\.com\/api\/v\d\/image\//, `${base_url.replace(/v1\/?$/, "v2")}/image/`)
      const link = /^https?:\/\//i.test(resume) ? resume : undefined

      useEffect(() => {
            let url = ""
            const stop = new AbortController()
            fetch(source, { signal: stop.signal })
                  .then((res) => (res.ok ? res.blob() : Promise.reject(new Error("Not found"))))
                  .then(async (blob) => {
                        const info = fileKind(new Uint8Array(await blob.slice(0, 4).arrayBuffer()))
                        if (stop.signal.aborted) return
                        url = URL.createObjectURL(new Blob([blob], { type: info.type }))
                        setFile({ ...info, url, size: blob.size })
                  })
                  .catch(() => !stop.signal.aborted && setFile({ kind: "error" }))
            return () => { stop.abort(); if (url) URL.revokeObjectURL(url) }
      }, [source])

      useEffect(() => {
            // Capture phase, so Escape closes the preview and leaves the popup below it open.
            const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); onClose() } }
            window.addEventListener("keydown", onKey, true)
            return () => window.removeEventListener("keydown", onKey, true)
      }, [onClose])

      const fileName = `Resume - ${name || "applicant"}.${file?.ext || "pdf"}`
      const showPdf = file?.kind === "pdf"
      const blocked = file && !showPdf && file.kind !== "image"

      return (
            <div className="dm-overlay rv-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
                  <div className="dm-panel ad rv" role="dialog" aria-modal="true" aria-labelledby="rv-title">
                        <header className="rv-head">
                              <span className="rv-icon" aria-hidden="true"><FileText size={20} /></span>
                              <div className="ad-id">
                                    <h2 id="rv-title">{name || "Resume"}</h2>
                                    <p>Resume{file?.size ? ` · ${file.ext.toUpperCase()} · ${file.size > 1048576 ? `${(file.size / 1048576).toFixed(1)} MB` : `${Math.ceil(file.size / 1024)} KB`}` : ""}</p>
                              </div>
                              <CopyButton value={resume} label="Copy resume link" />
                              {link && <a className="ad-copy" href={link} target="_blank" rel="noreferrer" aria-label="Open in new tab" title="Open in new tab"><ExternalLink size={17} /></a>}
                              {file?.url && !isNativeApp && <a className="ad-btn ad-primary rv-download" href={file.url} download={fileName}><Download size={17} /> <span>Download</span></a>}
                              <button type="button" className="ad-close" onClick={onClose} aria-label="Close"><X size={20} /></button>
                        </header>

                        <div className="rv-stage">
                              {!file && <div className="rv-state" role="status"><Loader2 size={28} className="animate-spin" /><p>Opening resume…</p></div>}
                              {showPdf && <PdfPages url={file.url} title={fileName} />}
                              {file?.kind === "image" && <img src={file.url} alt={fileName} />}
                              {blocked && (
                                    <div className="rv-state">
                                          <FileText size={44} />
                                          <strong>{file.kind === "error" ? "The resume could not be loaded" : "No preview for this file here"}</strong>
                                          <p>{file.kind === "error" ? "Open it in a new tab instead." : "Download or open it to read it."}</p>
                                          {link && <a className="ad-btn ad-primary" href={link} target="_blank" rel="noreferrer"><ExternalLink size={17} /> Open resume</a>}
                                    </div>
                              )}
                        </div>
                  </div>
            </div>
      )
}

// HTML email template: one minimal layout (white card, thin brand line, system font) shared by every message.
// Inline styles and tables only, because mail apps ignore most CSS. Candidate-supplied text is escaped.
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
const safeUrl = (v) => (/^https?:\/\/\S+$/i.test(String(v || "").trim()) ? String(v).trim() : "")

const COMPANY = {
      name: "Bright Future Soft",
      site: "https://brightfuturesoft.com",
      logo: "https://brightfuturesoft.com/src/Assctes/logo.png", // full wordmark, served from /public
      social: [["Facebook", "https://www.facebook.com/brightfuturesoft/"], ["LinkedIn", "https://www.linkedin.com/company/brightfuturesoft/"], ["X", "https://x.com/brightfuturebd"], ["WhatsApp", "https://wa.link/97394f"]],
      email: "hr@brightfuturesoft.com",
      phone: "+880 1805-040802",
      phoneHref: "+8801805040802",
      address: "Dhaka, Bangladesh",
}
const BRAND = "#0A65B4"
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"

function emailLayout({ title, intro, body, preheader }) {
      return `
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#f4f6f9;">${esc(preheader || title)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;padding:24px 12px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#ffffff;border:1px solid #e5e9f0;border-radius:8px;font-family:${FONT};color:#1f2937;">
      <tr><td style="height:3px;background:${BRAND};border-radius:8px 8px 0 0;font-size:0;line-height:0;">&nbsp;</td></tr>
      <tr><td style="padding:22px 32px;border-bottom:1px solid #eef1f5;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          <td align="left"><a href="${COMPANY.site}" style="text-decoration:none;"><img src="${COMPANY.logo}" width="150" alt="${COMPANY.name}" style="display:block;border:0;height:auto;max-width:150px;"></a></td>
          <td align="right" style="font-size:12px;color:#6b7280;letter-spacing:.06em;text-transform:uppercase;">Careers &amp; HR</td>
        </tr></table>
      </td></tr>
      <tr><td style="padding:28px 32px 4px;">
        <h1 style="margin:0;font-size:21px;line-height:1.3;font-weight:600;color:#111827;">${title}</h1>
      </td></tr>
      <tr><td style="padding:10px 32px 0;font-size:15px;line-height:1.65;color:#374151;">${intro}${body}</td></tr>
      <tr><td style="padding:6px 32px 28px;font-size:15px;line-height:1.6;color:#374151;">
        Best regards,<br><span style="font-weight:600;color:#111827;">HR Team, ${COMPANY.name}</span>
      </td></tr>
      <tr><td style="background:#0F2236;border-radius:0 0 8px 8px;padding:26px 32px;font-size:13px;line-height:1.7;color:#b8c4d3;">
        <div style="font-size:14px;font-weight:600;color:#ffffff;letter-spacing:.01em;">Envisioning the <span style="color:#5FB0F5;">FUTURE</span>, Building the <span style="color:#5FB0F5;">SOFTWARE</span>.</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;"><tr>
          <td valign="top" width="50%" style="padding-right:12px;font-size:13px;line-height:1.7;color:#b8c4d3;">
            <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#7f91a8;margin-bottom:4px;">Contact</div>
            <a href="mailto:${COMPANY.email}" style="color:#ffffff;text-decoration:none;">${COMPANY.email}</a><br>
            <a href="tel:${COMPANY.phoneHref}" style="color:#ffffff;text-decoration:none;">${COMPANY.phone}</a><br>
            <a href="${COMPANY.site}" style="color:#ffffff;text-decoration:none;">brightfuturesoft.com</a>
          </td>
          <td valign="top" width="50%" style="font-size:13px;line-height:1.7;color:#b8c4d3;">
            <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#7f91a8;margin-bottom:4px;">Office</div>
            <span style="color:#ffffff;">${COMPANY.name}</span><br>${COMPANY.address}
          </td>
        </tr></table>
        <div style="margin-top:16px;padding-top:14px;border-top:1px solid #243a52;">
          ${COMPANY.social.map(([n, u]) => `<a href="${u}" style="color:#5FB0F5;text-decoration:none;margin-right:14px;">${n}</a>`).join("")}
        </div>
        <div style="margin-top:12px;font-size:11px;color:#7f91a8;">You are receiving this email because you applied for a position at ${COMPANY.name}. Just reply to this email if you have a question.<br>&copy; ${new Date().getFullYear()} ${COMPANY.name}. All rights reserved.</div>
      </td></tr>
    </table>
  </td></tr>
</table>`
}

function getEmailTemplate({ type, candidateName, jobTitle, interviewData }) {
      const name = esc(candidateName)
      const role = jobTitle ? esc(jobTitle) : ""
      const p = (t) => `<p style="margin:0 0 14px;">${t}</p>`
      // Small boxed list: a label row for each fact, so the message can be scanned quickly.
      const facts = (rows) => `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:4px 0 18px;border:1px solid #eef1f5;border-radius:6px;">${rows.filter(Boolean).map((r, i, a) => `<tr><td style="padding:9px 14px;color:#6b7280;white-space:nowrap;width:1%;${i < a.length - 1 ? "border-bottom:1px solid #eef1f5;" : ""}">${r[0]}</td><td style="padding:9px 14px;color:#111827;font-weight:500;${i < a.length - 1 ? "border-bottom:1px solid #eef1f5;" : ""}">${r[1]}</td></tr>`).join("")}</table>`
      const steps = (items) => `<div style="font-weight:600;color:#111827;margin:0 0 6px;">What happens next</div><ol style="margin:0 0 16px;padding-left:20px;">${items.map((t) => `<li style="margin:0 0 5px;">${t}</li>`).join("")}</ol>`
      const forRole = role ? ` for the <b>${role}</b> position` : ""
      switch (type) {
            case "shortlist":
                  return emailLayout({
                        title: "You have been shortlisted",
                        preheader: `Good news about your application${role ? ` for ${jobTitle}` : ""}.`,
                        intro: p(`Dear ${name},`) + p(`Thank you for applying${forRole} at ${COMPANY.name}. We reviewed your application and are pleased to tell you that you have been <b>shortlisted</b> for the next stage of our hiring process.`),
                        body: facts([role && ["Position", role], ["Status", `<span style="color:#15803d;">Shortlisted</span>`]])
                              + steps(["Our HR team will contact you shortly by email or phone to arrange the next round.", "Please keep your phone and this email address available.", "No action is needed from you right now."]),
                  })
            case "reject":
                  return emailLayout({
                        title: "Update on your application",
                        preheader: `An update on your application${role ? ` for ${jobTitle}` : ""}.`,
                        intro: p(`Dear ${name},`) + p(`Thank you for applying${forRole} at ${COMPANY.name} and for the time you put into your application.`) + p("After careful review, we have decided not to move forward with your application at this time. This reflects the needs of this specific role and is not a judgement of your skills or experience."),
                        body: facts([role && ["Position", role], ["Status", "Not selected for this role"]])
                              + p(`We may keep your details on file and get in touch if a suitable role opens up. You are welcome to apply again at any time. Current openings are listed at <a href="${COMPANY.site}/careers" style="color:${BRAND};text-decoration:none;">brightfuturesoft.com/careers</a>.`)
                              + p("We wish you every success in your job search."),
                  })
            case "interview": {
                  const link = safeUrl(interviewData?.meetLink)
                  const button = link ? `<p style="margin:0 0 18px;"><a href="${esc(link)}" style="display:inline-block;background:${BRAND};color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:6px;">Join the interview</a></p>` : ""
                  return emailLayout({
                        title: "Interview invitation",
                        preheader: `Your interview${role ? ` for ${jobTitle}` : ""} is scheduled for ${interviewData?.date || ""} ${interviewData?.time || ""}.`,
                        intro: p(`Dear ${name},`) + p(`Thank you for your interest in ${COMPANY.name}. We would like to invite you to an interview${forRole}. The details are below.`),
                        body: facts([role && ["Position", role], ["Date", esc(interviewData?.date || "To be confirmed")], ["Time", esc(interviewData?.time || "To be confirmed") + ` <span style="color:#6b7280;font-weight:400;">(Bangladesh time)</span>`], ["Format", "Online video call"], link && ["Meeting link", `<a href="${esc(link)}" style="color:${BRAND};text-decoration:none;word-break:break-all;">${esc(link)}</a>`]])
                              + button
                              + steps(["Reply to this email to confirm that this time works for you. If it does not, suggest another time.", "Join the call a few minutes early with a stable internet connection, a working camera and microphone.", "Keep your CV handy and be ready to talk about your recent work."]),
                  })
            }
            default:
                  return ""
      }
}

export default Apply_List
