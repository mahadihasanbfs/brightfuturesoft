import React, { useContext, useState, useRef, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import logo from "../../../Assctes/logo.png";
import { 
      HiOutlineBars3, 
      HiOutlineXMark,
      HiOutlineSquares2X2,
      HiOutlineArrowRightOnRectangle,
      HiOutlineChevronRight,
      HiOutlineArrowUpRight,
      HiOutlinePhone,
      HiOutlineEnvelope
} from "react-icons/hi2";
import { AuthContext } from "../../../context/UseContext/AuthProvider";

const navigationItems = [
      { label: "Home", to: "/" },
      { label: "About", to: "/about" },
      { label: "Project", to: "/all_project" },
      { label: "Service", to: "/service" },
      { label: "Blog", to: "/blog" },
      { label: "Careers", to: "/careers" },
];

const Header = () => {
      const [isMenuOpen, setIsMenuOpen] = useState(false);
      const [profileOpen, setProfileOpen] = useState(false);
      const [profileOpen_sm, setProfileOpen_sm] = useState(false);

      const dropdownRef = useRef(null);
      const mobileProfileRef = useRef(null);

      const { user, setUser } = useContext(AuthContext);
      const navigate = useNavigate();

      const logOut = () => {
            setUser(null);
            localStorage.removeItem("data");
            navigate("/sign_in");
      };

      const navLinkClass = ({ isActive }) =>
            isActive
                  ? "nav-active relative inline-flex px-2 py-2 text-xs font-semibold after:absolute after:inset-x-2 after:-bottom-[2px] after:h-0.5 xl:px-2.5 xl:text-sm text-[#0A65B4]"
                  : "inline-flex px-2 py-2 text-xs font-medium text-slate-600 transition-colors hover:text-[#0A65B4] xl:px-2.5 xl:text-sm";

      /* -------- Outside Click Close -------- */
      useEffect(() => {
            const handleClickOutside = (event) => {
                  if (
                        dropdownRef.current &&
                        !dropdownRef.current.contains(event.target)
                  ) {
                        setProfileOpen(false);
                  }

                  if (
                        mobileProfileRef.current &&
                        !mobileProfileRef.current.contains(event.target)
                  ) {
                        setProfileOpen_sm(false);
                  }
            };

            document.addEventListener("mousedown", handleClickOutside);
            return () =>
                  document.removeEventListener("mousedown", handleClickOutside);
      }, []);

      /* -------- Prevent Scroll When Menu Open -------- */
      useEffect(() => {
            const previousOverflow = document.body.style.overflow;
            document.body.style.overflow = isMenuOpen ? "hidden" : previousOverflow;

            return () => {
                  document.body.style.overflow = previousOverflow;
            };
      }, [isMenuOpen]);

      useEffect(() => {
            const closeOnEscape = (event) => {
                  if (event.key === "Escape") {
                        setIsMenuOpen(false);
                        setProfileOpen(false);
                        setProfileOpen_sm(false);
                  }
            };

            document.addEventListener("keydown", closeOnEscape);
            return () => document.removeEventListener("keydown", closeOnEscape);
      }, []);

      return (
            <div>
                  <nav 
                        aria-label="Main navigation" 
                        className="fixed inset-x-0 top-0 z-50 border-b border-slate-200/80 bg-white/90 shadow-xs backdrop-blur-xl px-4 sm:px-6 lg:px-8 transition-all"
                  >
                        <div className="grid h-[68px] sm:h-[72px] w-full mx-auto max-w-7xl grid-cols-[1fr_auto_1fr] items-center">

                              {/* Logo */}
                              <Link 
                                    to="/" 
                                    onClick={() => setIsMenuOpen(false)} 
                                    className="inline-flex items-center gap-2.5 whitespace-nowrap focus:outline-none"
                              >
                                    <img src={logo} alt="Bright Future Soft" className="h-8 sm:h-9 object-contain" />
                              </Link>

                              {/* Desktop Navigation */}
                              <div className="hidden items-center justify-center xl:flex">
                                    <ul className="flex items-center gap-3 2xl:gap-6">
                                          {navigationItems.map(({ label, to }) => (
                                                <li key={to}>
                                                      <NavLink to={to} className={navLinkClass}>
                                                            {label}
                                                      </NavLink>
                                                </li>
                                          ))}
                                    </ul>
                              </div>

                              {/* Desktop Right Actions */}
                              <div className="hidden items-center justify-end xl:flex">
                                    {!user ? (
                                          <Link to="/book" 
                                                 
                                                className="header-primary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold shadow-xs transition-all hover:brightness-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#0A65B4]/30"
                                          >
                                                <span>Book a call</span>
                                                <HiOutlineArrowUpRight className="text-sm" aria-hidden="true" />
                                          </Link>
                                    ) : (
                                          <div className="relative" ref={dropdownRef}>
                                                <button
                                                      onClick={() => setProfileOpen(!profileOpen)}
                                                      aria-label="Open account menu"
                                                      aria-expanded={profileOpen}
                                                      className="relative rounded-full p-0.5 transition-all duration-200 hover:ring-2 hover:ring-[#0A65B4]/30 focus:outline-none focus:ring-2 focus:ring-[#0A65B4]"
                                                >
                                                      <img 
                                                            src={user?.image || "/favicon.ico"} 
                                                            alt={user?.name || "User"} 
                                                            className="h-9 w-9 rounded-full border border-slate-200 object-cover shadow-2xs" 
                                                      />
                                                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                                                </button>

                                                {/* Aesthetic Profile Dropdown */}
                                                {profileOpen && (
                                                      <div className="absolute right-0 top-full mt-2.5 w-[248px] overflow-hidden rounded-lg border border-[#d9e2ec] bg-white shadow-[0_24px_56px_-16px_rgba(20,34,53,0.35)] animate-in fade-in slide-in-from-top-2 duration-150 z-50">
                                                            <div className="flex items-center gap-2.5 px-3.5 py-3 bg-[#f6f9fc] border-b border-[#e6edf5]">
                                                                  <div className="relative flex-shrink-0">
                                                                        <img
                                                                              src={user?.image || "/favicon.ico"}
                                                                              alt={user?.name || "User"}
                                                                              className="h-9 w-9 rounded-full border-2 border-white object-cover shadow-sm"
                                                                        />
                                                                        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                                                                  </div>
                                                                  <div className="min-w-0 flex-1">
                                                                        <p className="text-[13.5px] font-semibold text-[#142235] truncate leading-tight">{user?.name || "Member Account"}</p>
                                                                        <p className="text-[11.5px] text-[#66758a] truncate mt-0.5">{user?.email || "Signed in"}</p>
                                                                  </div>
                                                            </div>
                                                            <div className="p-1">
                                                                  <Link
                                                                        to="/dashboard/home"
                                                                        onClick={() => setProfileOpen(false)}
                                                                        className="group flex items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-[13.5px] font-medium text-[#27364b] hover:bg-[#0A65B4]/8 hover:text-[#0A65B4] transition-colors"
                                                                  >
                                                                        <span className="grid h-7 w-7 place-items-center rounded-[3px] bg-[#eaf3ff] text-[#0A65B4]"><HiOutlineSquares2X2 className="text-[16px]" /></span>
                                                                        <span className="flex-1">Dashboard</span>
                                                                        <HiOutlineChevronRight className="text-sm text-slate-300 group-hover:text-[#0A65B4]" />
                                                                  </Link>
                                                            </div>
                                                            <div className="p-1 border-t border-[#e6edf5]">
                                                                  <button
                                                                        onClick={() => {
                                                                              logOut();
                                                                              setProfileOpen(false);
                                                                        }}
                                                                        className="group flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-[14px] font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                                                                  >
                                                                        <span className="grid h-7 w-7 place-items-center rounded-[3px] bg-rose-50 text-rose-600"><HiOutlineArrowRightOnRectangle className="text-[16px]" /></span>
                                                                        <span>Log out</span>
                                                                  </button>
                                                            </div>
                                                      </div>
                                                )}
                                          </div>
                                    )}
                              </div>

                              {/* Mobile Right Section (Profile + Hamburger) */}
                              <div className="relative col-start-3 ml-auto flex items-center gap-2.5 xl:hidden">
                                    {/* Mobile User Profile Button */}
                                    {user && (
                                          <div className="relative" ref={mobileProfileRef}>
                                                <button
                                                      onClick={() => setProfileOpen_sm(!profileOpen_sm)}
                                                      aria-label="Open account menu"
                                                      aria-expanded={profileOpen_sm}
                                                      className="relative rounded-full p-0.5 transition-all focus:outline-none focus:ring-2 focus:ring-[#0A65B4]/20 active:scale-95"
                                                >
                                                      <img 
                                                            src={user?.image || "/favicon.ico"} 
                                                            alt={user?.name || "User"} 
                                                            className="h-8 w-8 rounded-full border border-slate-200 object-cover shadow-2xs" 
                                                      />
                                                      <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                                                </button>

                                                {/* Mobile Profile Dropdown */}
                                                {profileOpen_sm && (
                                                      <div className="absolute -right-[47px] sm:-right-[51px] top-full mt-3 w-[min(236px,calc(100vw-24px))] overflow-visible rounded-[4px] border border-[#d9e2ec] bg-white shadow-[0_24px_56px_-16px_rgba(20,34,53,0.35)] animate-in fade-in slide-in-from-top-2 duration-150 z-50">
                                                            <span aria-hidden="true" className="absolute -top-1.5 right-[58px] sm:right-[62px] h-3 w-3 rotate-45 border-l border-t border-[#d9e2ec] bg-[#f6f9fc]" />
                                                            <div className="flex items-center gap-2.5 px-3.5 py-3 rounded-t-[3px] bg-[#f6f9fc] border-b border-[#e6edf5]">
                                                                  <div className="relative flex-shrink-0">
                                                                        <img
                                                                              src={user?.image || "/favicon.ico"}
                                                                              alt={user?.name || "User"}
                                                                              className="h-9 w-9 rounded-full border-2 border-white object-cover shadow-sm"
                                                                        />
                                                                        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                                                                  </div>
                                                                  <div className="min-w-0 flex-1">
                                                                        <p className="text-[13.5px] font-semibold text-[#142235] truncate leading-tight">{user?.name || "Member Account"}</p>
                                                                        <p className="text-[11.5px] text-[#66758a] truncate mt-0.5">{user?.email || "Signed in"}</p>
                                                                  </div>
                                                            </div>
                                                            <div className="p-1">
                                                                  <Link
                                                                        to="/dashboard/home"
                                                                        onClick={() => setProfileOpen_sm(false)}
                                                                        className="group flex items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-[13.5px] font-medium text-[#27364b] hover:bg-[#0A65B4]/8 hover:text-[#0A65B4] transition-colors"
                                                                  >
                                                                        <span className="grid h-7 w-7 place-items-center rounded-[3px] bg-[#eaf3ff] text-[#0A65B4]"><HiOutlineSquares2X2 className="text-[16px]" /></span>
                                                                        <span className="flex-1">Dashboard</span>
                                                                        <HiOutlineChevronRight className="text-sm text-slate-300 group-hover:text-[#0A65B4]" />
                                                                  </Link>
                                                            </div>
                                                            <div className="p-1 border-t border-[#e6edf5]">
                                                                  <button
                                                                        onClick={() => {
                                                                              logOut();
                                                                              setProfileOpen_sm(false);
                                                                        }}
                                                                        className="group flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-[14px] font-medium text-rose-600 hover:bg-rose-50 transition-colors"
                                                                  >
                                                                        <span className="grid h-7 w-7 place-items-center rounded-[3px] bg-rose-50 text-rose-600"><HiOutlineArrowRightOnRectangle className="text-[16px]" /></span>
                                                                        <span>Log out</span>
                                                                  </button>
                                                            </div>
                                                      </div>
                                                )}
                                          </div>
                                    )}

                                    {/* Minimalist Aesthetic Hamburger Toggle */}
                                    <button
                                          onClick={() => setIsMenuOpen(!isMenuOpen)}
                                          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                                          aria-expanded={isMenuOpen}
                                          className="flex h-10 w-10 items-center justify-center rounded-[3px] border border-[#cfd9e4] bg-white text-[#142235] transition-colors hover:bg-[#f3f7fb] hover:border-[#0A65B4] active:bg-[#eaf3ff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A65B4]/40"
                                    >
                                          {isMenuOpen ? (
                                                <HiOutlineXMark className="text-xl text-[#142235] transition-transform duration-200" />
                                          ) : (
                                                <HiOutlineBars3 className="text-xl text-[#142235] transition-transform duration-200" />
                                          )}
                                    </button>
                              </div>
                        </div>

                        {/* Mobile Backdrop Overlay */}
                        <div
                              onClick={() => setIsMenuOpen(false)}
                              className="hidden"
                        />

                        {/* Mobile menu: solid white, clean list */}
                        <div
                              aria-hidden={!isMenuOpen}
                              inert={!isMenuOpen}
                              className={`fixed inset-x-0 top-[68px] sm:top-[72px] h-[calc(100dvh-68px)] sm:h-[calc(100dvh-72px)] z-50 border-t border-[#e6edf5] bg-white transition-all duration-200 xl:hidden ${
                                    isMenuOpen
                                          ? "overflow-y-auto opacity-100 translate-y-0"
                                          : "pointer-events-none overflow-hidden opacity-0 -translate-y-2"
                              }`}
                        >
                              <div className="mx-auto flex min-h-full max-w-md flex-col px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3">
                                    <ul className="flex flex-col">
                                          {navigationItems.map(({ label, to }) => (
                                                <li key={to} className="border-b border-[#edf1f6]">
                                                      <NavLink
                                                            to={to}
                                                            onClick={() => setIsMenuOpen(false)}
                                                            className={({ isActive }) =>
                                                                  `flex items-center justify-between py-4 text-[17px] font-medium transition-colors ${
                                                                        isActive ? "text-[#0A65B4] font-semibold" : "text-[#27364b] hover:text-[#0A65B4]"
                                                                  }`
                                                            }
                                                      >
                                                            {label}
                                                            <HiOutlineChevronRight className="text-sm text-slate-300" />
                                                      </NavLink>
                                                </li>
                                          ))}
                                    </ul>

                                    {!user ? (
                                          <div className="mt-auto grid gap-2 pt-8">
                                                <Link
                                                      to="/book"
                                                      onClick={() => setIsMenuOpen(false)}
                                                      className="flex h-12 items-center justify-center gap-2 rounded-[2px] bg-[#0A65B4] text-[15px] font-semibold text-white active:bg-[#084F8D]"
                                                >
                                                      Book a call
                                                      <HiOutlineArrowUpRight className="text-base" />
                                                </Link>
                                                <div className="grid grid-cols-2 gap-2">
                                                      <a href="tel:+8801805040802" className="flex h-11 items-center justify-center gap-2 rounded-[2px] border border-[#d9e2ec] text-[14px] font-medium text-[#27364b]">
                                                            <HiOutlinePhone className="text-base text-[#0A65B4]" /> Call us
                                                      </a>
                                                      <a href="mailto:contact@brightfuturesoft.com" className="flex h-11 items-center justify-center gap-2 rounded-[2px] border border-[#d9e2ec] text-[14px] font-medium text-[#27364b]">
                                                            <HiOutlineEnvelope className="text-base text-[#0A65B4]" /> Email us
                                                      </a>
                                                </div>
                                          </div>
                                    ) : (
                                          <div className="mt-auto border border-[#d9e2ec] bg-[#f6f9fc]">
                                                <div className="flex items-center gap-3 px-3.5 py-3">
                                                      <img
                                                            src={user?.image || "/favicon.ico"}
                                                            alt={user?.name || "User"}
                                                            className="h-10 w-10 rounded-full border border-white object-cover"
                                                      />
                                                      <div className="min-w-0 flex-1">
                                                            <p className="truncate text-[14px] font-semibold text-[#142235]">{user?.name || "User"}</p>
                                                            <p className="truncate text-[12px] text-[#66758a]">{user?.email || "Signed in"}</p>
                                                      </div>
                                                </div>
                                                <div className="grid grid-cols-2 border-t border-[#d9e2ec]">
                                                      <Link
                                                            to="/dashboard/home"
                                                            onClick={() => setIsMenuOpen(false)}
                                                            className="flex h-12 items-center justify-center gap-2 border-r border-[#d9e2ec] text-[14px] font-semibold text-[#0A65B4]"
                                                      >
                                                            <HiOutlineSquares2X2 className="text-base" /> Dashboard
                                                      </Link>
                                                      <button
                                                            onClick={() => {
                                                                  logOut();
                                                                  setIsMenuOpen(false);
                                                            }}
                                                            className="flex h-12 items-center justify-center gap-2 text-[14px] font-semibold text-rose-600"
                                                      >
                                                            <HiOutlineArrowRightOnRectangle className="text-base" /> Log out
                                                      </button>
                                                </div>
                                          </div>
                                    )}
                              </div>
                        </div>
                  </nav>

            </div>
      );
};

export default Header;


