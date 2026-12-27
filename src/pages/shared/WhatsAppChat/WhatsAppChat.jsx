import React, { useState, useEffect, useRef } from "react";
import { BsWhatsapp, BsPatchCheckFill } from "react-icons/bs";
import { IoSend, IoClose } from "react-icons/io5";
import { HiOutlineComputerDesktop, HiOutlineDevicePhoneMobile, HiOutlineBuildingOffice2, HiOutlineBolt } from "react-icons/hi2";
import logoImg from "../../../Assctes/logo.png";

const WhatsAppChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [hasOpened, setHasOpened] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const widgetRef = useRef(null);
  const inputRef = useRef(null);
  const hasInteractedRef = useRef(false);
  const pendingSoundRef = useRef(false);

  const phoneNumber = "8801805040802"; // Official BFS WhatsApp number

  const quickPrompts = [
    { Icon: HiOutlineComputerDesktop, label: "Custom Software", text: "Hi Bright Future Soft, I would like to discuss a custom software project." },
    { Icon: HiOutlineDevicePhoneMobile, label: "Mobile App", text: "Hello! I am looking to build a mobile application (iOS & Android)." },
    { Icon: HiOutlineBuildingOffice2, label: "ERP & SaaS", text: "Hi, I need consultation on developing an ERP or SaaS system." },
    { Icon: HiOutlineBolt, label: "Hire Developers", text: "Hello, I am interested in hiring dedicated engineers for our team." }
  ];

  // Sound chime with dual engine (WAV file + Web Audio API fallback)
  const playChime = () => {
    let played = false;
    try {
      const audio = new Audio("/whatsapp-notification.wav");
      audio.volume = 0.5;
      const promise = audio.play();
      if (promise !== undefined) {
        promise
          .then(() => { played = true; })
          .catch(() => { playWebAudioChime(); });
      }
    } catch {
      playWebAudioChime();
    }
    if (!played) playWebAudioChime();
  };

  const playWebAudioChime = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const playTone = (freq, offset, duration, gainLevel) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(gainLevel, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + duration);
      };
      playTone(659.25, 0, 0.18, 0.25);
      playTone(880.0, 0.1, 0.25, 0.3);
      setTimeout(() => {
        if (ctx.state !== "closed") ctx.close().catch(() => {});
      }, 500);
    } catch {
      // Autoplay fallback safe
    }
  };

  // Pre-unlock audio on first touch/interaction
  useEffect(() => {
    const unlock = () => {
      hasInteractedRef.current = true;
      if (pendingSoundRef.current) {
        pendingSoundRef.current = false;
        playChime();
      }
    };
    window.addEventListener("click", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });
    window.addEventListener("scroll", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("touchstart", unlock);
      window.removeEventListener("scroll", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // Show tooltip after 3.2s
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!hasOpened) {
        setShowTooltip(true);
        if (hasInteractedRef.current) {
          playChime();
        } else {
          pendingSoundRef.current = true;
          playChime();
        }
      }
    }, 3200);
    return () => clearTimeout(timer);
  }, [hasOpened]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (widgetRef.current && !widgetRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setShowTooltip(false);
      setHasOpened(true);
      pendingSoundRef.current = false;
      setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen]);

  const toggleChat = () => {
    setIsOpen((prev) => !prev);
    setShowTooltip(false);
    setHasOpened(true);
    pendingSoundRef.current = false;
  };

  const handleSendMessage = (textToSend = message) => {
    const finalText = textToSend.trim() || "Hi Bright Future Soft, I would like to inquire about your software development services.";
    const encoded = encodeURIComponent(finalText);
    window.open(`https://wa.me/${phoneNumber}?text=${encoded}`, "_blank", "noopener,noreferrer");
    setMessage("");
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const selectPrompt = (promptText) => {
    setMessage(promptText);
    inputRef.current?.focus();
  };

  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const wallpaper = {
    backgroundColor: "#efeae2",
    backgroundImage: "radial-gradient(rgba(11,20,26,0.045) 1px, transparent 1px)",
    backgroundSize: "14px 14px",
  };

  return (
    <div ref={widgetRef} className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 font-sans select-none print:hidden">
      {isOpen && (
        <div className="sm:hidden fixed inset-0 bg-black/40 -z-10 animate-in fade-in" onClick={() => setIsOpen(false)} aria-hidden="true"></div>
      )}
      {isOpen && (
        <div
          className="max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:mb-0 mb-3 w-[330px] bg-white rounded-lg max-sm:rounded-t-xl shadow-[0_28px_70px_-18px_rgba(11,20,26,0.5)] overflow-hidden border border-[#cfd6dd] flex flex-col animate-in fade-in zoom-in-95"
          style={{ maxHeight: "min(520px, 88vh)" }}
        >
          {/* Header */}
          <div style={{ color: "#fff", background: "linear-gradient(135deg,#0b8a78 0%,#075E54 100%)" }} className="relative shrink-0 pl-3.5 pr-2 pb-3 pt-3 max-sm:pt-4 flex items-center gap-2.5">
            <span className="sm:hidden absolute top-1.5 left-1/2 -translate-x-1/2 w-9 h-1 rounded-full bg-white/45"></span>
            <div className="relative shrink-0">
              <div
                role="img"
                aria-label="Bright Future Soft"
                className="w-10 h-10 rounded-full ring-2 ring-white/90"
                style={{ backgroundColor: "#0a65b4", backgroundImage: "url(/logo192.png)", backgroundRepeat: "no-repeat", backgroundSize: "370% auto", backgroundPosition: "-15px -21px" }}
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#25D366] border-2 border-[#0a7d6e]"></span>
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <h3 className="flex items-center gap-1.5 font-semibold text-[14.5px] truncate" style={{ color: "#fff" }}>
                Bright Future Soft
                <BsPatchCheckFill className="text-[#7fd8ff] text-[13px] shrink-0" aria-label="Verified" />
              </h3>
              <p className="text-[12px] mt-0.5" style={{ color: "rgba(255,255,255,0.85)" }}>Online · replies in minutes</p>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-9 h-9 shrink-0 rounded-md flex items-center justify-center transition-colors hover:bg-white/25 active:scale-95"
              style={{ color: "#fff", backgroundColor: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.32)" }}
              aria-label="Close chat"
            >
              <IoClose className="text-[22px]" />
            </button>
          </div>

          {/* Conversation */}
          <div className="px-3 py-3 overflow-y-auto flex-1 text-left" style={{ ...wallpaper, minHeight: "190px" }}>
            <div className="mx-auto w-fit mb-3 px-3 py-1 rounded-md bg-white/90 text-[11.5px] text-[#54656f] shadow-sm">Today</div>

            <div className="relative max-w-[88%] bg-white rounded-md rounded-tl-none px-3 pt-2.5 pb-1.5 shadow-sm">
              <span className="absolute -left-1.5 top-0 w-0 h-0 border-t-[8px] border-t-white border-l-[8px] border-l-transparent"></span>
              <p className="text-[13.5px] text-[#111b21] leading-snug">
                Hello! 👋 Welcome to <strong>Bright Future Soft</strong>.
              </p>
              <p className="text-[13.5px] text-[#111b21] leading-snug mt-1">
                How can we help with your project? Pick a topic below or type your message.
              </p>
              <div className="flex items-center justify-end gap-1 mt-1 text-[11px] text-[#667781]">
                <span>{time}</span>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {quickPrompts.map((prompt, idx) => {
                const on = message === prompt.text;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectPrompt(prompt.text)}
                    className={`flex items-center justify-start gap-2 h-11 sm:h-10 px-3 rounded-md text-[14px] sm:text-[13px] font-semibold whitespace-nowrap border transition-all active:scale-[0.97] ${
                      on ? "bg-[#d9fdd3] border-[#25D366] text-[#075E54] shadow-sm" : "bg-white border-transparent text-[#111b21] shadow-sm hover:border-[#00a884] hover:text-[#075E54]"
                    }`}
                  >
                    <prompt.Icon className={`text-[17px] shrink-0 ${on ? "text-[#075E54]" : "text-[#00a884]"}`} />
                    <span className="truncate">{prompt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Message bar */}
          <div className="px-2.5 pt-2 bg-[#f0f2f5] pb-[max(8px,env(safe-area-inset-bottom))]">
            <div className="flex items-end gap-2">
              <div className="flex-1 min-w-0 bg-white rounded-md border border-[#cfd6dd] focus-within:border-[#00a884] focus-within:shadow-[0_0_0_3px_rgba(0,168,132,0.15)] transition-all">
                <textarea
                  ref={inputRef}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = Math.min(e.target.scrollHeight, 110) + "px";
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Write your message here..."
                  aria-label="Your message"
                  className="block w-full text-[16px] sm:text-[14px] text-[#111b21] placeholder:text-[#8696a0] border-0 bg-transparent outline-none focus:outline-none focus:ring-0 resize-none "
                  rows={1}
                  style={{ height: "48px", minHeight: "48px", maxHeight: "110px", boxShadow: "none", padding: "12px 14px", lineHeight: "24px" }}
                />
              </div>
              <button
                type="button"
                onClick={() => handleSendMessage()}
                className="w-12 h-12 rounded-md bg-[#00a884] hover:bg-[#008f6f] active:scale-90 text-white flex items-center justify-center transition-all shrink-0 shadow-md"
                aria-label="Send message"
                title="Send via WhatsApp"
                style={{ backgroundColor: "#00a884", opacity: 1 }}
              >
                <IoSend className="text-xl" />
              </button>
            </div>
            <p className="mt-1.5 mb-1 px-1 text-[11.5px] text-[#54656f] leading-snug">
              Your message opens in WhatsApp so we can reply there.
            </p>
          </div>
        </div>
      )}

      {!isOpen && showTooltip && (
        <div
          onClick={toggleChat}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && toggleChat()}
          className="absolute bottom-[68px] right-0 w-[min(272px,calc(100vw-32px))] bg-white p-3.5 rounded-lg border border-[#cfd6dd] text-left cursor-pointer animate-in fade-in slide-in-from-bottom-2"
          style={{ boxShadow: "0 18px 44px -14px rgba(11,20,26,0.35)" }}
        >
          <div className="absolute -bottom-1.5 right-5 w-3 h-3 bg-white border-r border-b border-black/5 rotate-45"></div>
          <button
            onClick={(e) => { e.stopPropagation(); setShowTooltip(false); }}
            className="absolute top-2 right-2 w-7 h-7 rounded-md text-[#54656f] border border-[#e3e8ee] hover:bg-[#f0f2f5] flex items-center justify-center"
            aria-label="Close"
          >
            <IoClose className="text-lg" />
          </button>
          <div className="flex items-center gap-3 pr-5">
            <div className="relative shrink-0">
              <div
                role="img"
                aria-label="Bright Future Soft"
                className="w-10 h-10 rounded-full"
                style={{ backgroundColor: "#0a65b4", backgroundImage: "url(/logo192.png)", backgroundRepeat: "no-repeat", backgroundSize: "370% auto", backgroundPosition: "-15px -21px" }}
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#25D366] border-2 border-white"></span>
            </div>
            <div className="min-w-0 leading-tight">
              <p className="text-[14px] font-semibold" style={{ color: "#111b21" }}>Chat with us</p>
              <p className="text-[12.5px] mt-0.5" style={{ color: "#667781" }}>Replies in minutes</p>
            </div>
          </div>
          <p className="hidden sm:block text-[13px] leading-snug mt-3" style={{ color: "#3b4a54" }}>
            Have a project in mind? Talk to our engineers directly on WhatsApp.
          </p>
          <div
            className="mt-3 flex items-center justify-center gap-2 h-11 sm:h-10 rounded-md text-[14px] font-semibold"
            style={{ backgroundColor: "#00a884", color: "#fff", opacity: 1 }}
          >
            <BsWhatsapp className="text-base" /> Start chat
          </div>
        </div>
      )}

      <button
        onClick={toggleChat}
        className={`${isOpen ? "max-sm:hidden" : ""} relative group w-[52px] h-[52px] rounded-full flex items-center justify-center transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-[#25D366]/30 ${
          isOpen
            ? "bg-white text-[#54656f] border border-black/10 shadow-lg"
            : "bg-[#25D366] hover:bg-[#1ebd5a] text-white shadow-[0_10px_24px_-6px_rgba(18,140,126,0.6)] hover:scale-105 active:scale-95"
        }`}
        aria-label="Toggle WhatsApp Chat"
      >
        {isOpen ? (
          <IoClose className="text-2xl" />
        ) : (
          <>
            <BsWhatsapp className="text-[27px] text-white" />
            {!hasOpened && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                1
              </span>
            )}
          </>
        )}
      </button>
    </div>
  );
};

export default WhatsAppChat;
