"use client";

import { AuthProvider, useAuth } from "@/lib/auth/auth-context";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useCallback, Suspense } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  LogOut,
  MapPin,
  ClipboardList,
  Bell,
  Calendar as CalendarIcon,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
  MessageSquare,
  Download,
  Gift,
  ChevronDown,
  ChevronRight,
  X,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
import { Button } from "@/components/ui/button";

type NavSubItem = {
  name: string;
  jobId: string;
  path: string;
};

type NavItem = {
  name: string;
  path: string;
  icon: React.ReactNode;
  badge?: number;
  subItems?: NavSubItem[];
};

const APPLICATION_SUB_ITEMS: NavSubItem[] = [
  {
    name: "Part-time (Vĩnh Long)",
    jobId: "agari-part-time",
    path: "/admin/applications?jobId=agari-part-time",
  },
  {
    name: "Bến Cát (Bình Dương)",
    jobId: "ben-cat-binh-duong",
    path: "/admin/applications?jobId=ben-cat-binh-duong",
  },
  {
    name: "KV TP.HCM",
    jobId: "hcm-fulltime,hcm-binh-tan,hcm-tan-phu,tech-link-quan-7",
    path: "/admin/applications?jobId=hcm-fulltime,hcm-binh-tan,hcm-tan-phu,tech-link-quan-7",
  },
  {
    name: "KV MeKong",
    jobId: "lap-vo-dong-thap,thot-not-can-tho,long-thoi-can-tho",
    path: "/admin/applications?jobId=lap-vo-dong-thap,thot-not-can-tho,long-thoi-can-tho",
  },
  {
    name: "Full-time",
    jobId: "spx-fulltime,long-thoi-can-tho",
    path: "/admin/applications?jobId=spx-fulltime,long-thoi-can-tho",
  },
  {
    name: "S-BPO (Tạm ngưng)",
    jobId: "warehouse-rotating-shift,soc-trang",
    path: "/admin/applications?jobId=warehouse-rotating-shift,soc-trang",
  },
  {
    name: "Tech Link Q.7 (Tạm ngưng)",
    jobId: "tech-link-quan-7",
    path: "/admin/applications?jobId=tech-link-quan-7",
  },
];

function AdminSidebarContent({
  isOpen,
  onCloseMobile,
  unreadChatCount,
}: {
  isOpen: boolean;
  onCloseMobile: () => void;
  unreadChatCount: number;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeJobId = searchParams.get("jobId") || "";
  const { logout, user, isConsultant } = useAuth();
  const isApplicationsPage = pathname.startsWith("/admin/applications");
  const [appsExpanded, setAppsExpanded] = useState(true);

  useEffect(() => {
    if (isApplicationsPage) {
      setAppsExpanded(true);
    }
  }, [isApplicationsPage]);

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: "Tổng quan & CSKH",
      items: [
        { name: "Dashboard", path: "/admin", icon: <LayoutDashboard size={18} /> },
        {
          name: "Chat Online & Hồ sơ",
          path: "/admin/chat",
          icon: <MessageSquare size={18} />,
          badge: unreadChatCount,
        },
      ],
    },
    {
      title: "Quản lý ứng viên",
      items: [
        {
          name: "Hồ sơ ứng tuyển",
          path: "/admin/applications",
          icon: <Users size={18} />,
          subItems: APPLICATION_SUB_ITEMS,
        },
        {
          name: "Theo dõi ứng viên",
          path: "/admin/tracking",
          icon: <UserCheck size={18} />,
        },
        {
          name: "Giới thiệu nhân sự",
          path: "/admin/referrals",
          icon: <Gift size={18} />,
        },
      ],
    },
    {
      title: "Vận hành & Hệ thống",
      items: [
        {
          name: "Báo cáo",
          path: "/admin/reports",
          icon: <FileSpreadsheet size={18} />,
        },
        {
          name: "Quản lý tin tuyển dụng",
          path: "/admin/jobs",
          icon: <ClipboardList size={18} />,
        },
        {
          name: "Khu vực tuyển dụng",
          path: "/admin/locations",
          icon: <MapPin size={18} />,
        },
      ],
    },
  ];

  const filteredGroups = isConsultant
    ? [
        {
          title: "CSKH",
          items: navGroups[0].items.filter((i) => i.path === "/admin/chat"),
        },
      ]
    : navGroups;

  return (
    <>
      {isOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/50 backdrop-blur-[1px] z-20 md:hidden"
        />
      )}
      <aside
        className={`bg-[#0F172A] text-slate-300 min-h-screen shrink-0 shadow-xl z-30 transition-all duration-300 overflow-hidden ${
          isOpen
            ? "w-64 fixed md:relative inset-y-0 left-0"
            : "w-0 hidden md:block md:w-0 md:relative"
        }`}
      >
        <div className="w-64 flex flex-col h-full">
          <div className="h-14 md:h-16 flex items-center justify-between px-5 bg-[#D90000] text-white font-black text-lg tracking-wider uppercase shrink-0">
            <div>
              AGARI{" "}
              <span className="font-light ml-1 text-xs tracking-widest opacity-90">
                ADMIN
              </span>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-lg hover:bg-white/15 focus:outline-none"
              aria-label="Đóng menu"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 py-4 overflow-y-auto custom-scrollbar">
            <nav className="space-y-4 px-3">
              {filteredGroups.map((group) => (
                <div key={group.title} className="space-y-1">
                  <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {group.title}
                  </div>
                  {group.items.map((item) => {
                    const hasSub = Boolean(item.subItems?.length);
                    const isParentOnlyActive =
                      item.path === "/admin"
                        ? pathname === "/admin"
                        : hasSub
                        ? isApplicationsPage && !activeJobId
                        : pathname.startsWith(item.path);

                    return (
                      <div key={item.name} className="space-y-1">
                        <div className="flex items-center gap-1">
                          <Link
                            href={item.path}
                            onClick={onCloseMobile}
                            className={`flex-1 flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-medium whitespace-nowrap transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/60 ${
                              isParentOnlyActive
                                ? "bg-[#D90000] text-white shadow-md shadow-red-950/40"
                                : hasSub && isApplicationsPage
                                ? "bg-slate-800/80 text-white"
                                : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                            }`}
                          >
                            <span className="flex items-center gap-2.5 truncate">
                              {item.icon}
                              <span className="truncate">{item.name}</span>
                            </span>
                            {typeof item.badge === "number" && item.badge > 0 && (
                              <span className="min-w-5 h-5 px-1.5 rounded-full bg-yellow-400 text-red-950 font-black text-[11px] flex items-center justify-center">
                                {item.badge}
                              </span>
                            )}
                          </Link>
                          {hasSub && (
                            <button
                              type="button"
                              onClick={() => setAppsExpanded((v) => !v)}
                              title={appsExpanded ? "Thu gọn mục con" : "Mở rộng mục con"}
                              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors focus:outline-none"
                            >
                              {appsExpanded ? (
                                <ChevronDown size={15} />
                              ) : (
                                <ChevronRight size={15} />
                              )}
                            </button>
                          )}
                        </div>

                        {hasSub && appsExpanded && (
                          <div className="ml-4 pl-3 border-l border-slate-700/70 space-y-0.5 py-0.5">
                            {item.subItems!.map((sub) => {
                              const isSubActive =
                                isApplicationsPage && activeJobId === sub.jobId;
                              return (
                                <Link
                                  key={sub.name}
                                  href={sub.path}
                                  onClick={onCloseMobile}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-red-400 ${
                                    isSubActive
                                      ? "bg-[#D90000] text-white font-semibold shadow-sm"
                                      : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      isSubActive ? "bg-yellow-300" : "bg-slate-600"
                                    }`}
                                  />
                                  <span className="truncate">{sub.name}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          <div className="p-4 border-t border-slate-800/60 bg-[#0B1120] shrink-0">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-sm shadow-inner shrink-0">
                {user?.email?.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <div
                  className="text-xs font-semibold text-slate-200 truncate"
                  title={user?.email || ""}
                >
                  {user?.email}
                </div>
                <div className="text-[11px] text-slate-500">
                  {isConsultant ? "Nhân viên tư vấn" : "Quản trị viên"}
                </div>
              </div>
            </div>
            <button
              onClick={logout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors focus:outline-none"
            >
              <LogOut size={15} />
              Đăng xuất
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

function AdminSidebar({
  isOpen,
  onCloseMobile,
  unreadChatCount,
}: {
  isOpen: boolean;
  onCloseMobile: () => void;
  unreadChatCount: number;
}) {
  return (
    <Suspense fallback={null}>
      <AdminSidebarContent
        isOpen={isOpen}
        onCloseMobile={onCloseMobile}
        unreadChatCount={unreadChatCount}
      />
    </Suspense>
  );
}

function AdminHeader({
  isSidebarOpen,
  toggleSidebar,
  unreadChatCount,
  installPrompt,
  onInstallApp,
}: {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  unreadChatCount: number;
  installPrompt: BeforeInstallPromptEvent | null;
  onInstallApp: () => void;
}) {
  const { user, isConsultant, logout } = useAuth();
  const pathname = usePathname();
  const [currentDate, setCurrentDate] = useState("");

  const getHeaderTitle = () => {
    if (pathname === "/admin") return "Tổng quan Dashboard";
    if (pathname.startsWith("/admin/chat")) return "Chat Online & Hồ sơ";
    if (pathname.startsWith("/admin/applications")) return "Quản lý hồ sơ ứng tuyển";
    if (pathname.startsWith("/admin/tracking")) return "Theo dõi ứng viên";
    if (pathname.startsWith("/admin/referrals")) return "Giới thiệu nhân sự";
    if (pathname.startsWith("/admin/reports")) return "Báo cáo & Xuất dữ liệu";
    if (pathname.startsWith("/admin/jobs")) return "Quản lý tin tuyển dụng";
    if (pathname.startsWith("/admin/locations")) return "Khu vực tuyển dụng";
    return "AGARI Admin";
  };

  useEffect(() => {
    const now = new Date();
    const days = [
      "Chủ nhật",
      "Thứ 2",
      "Thứ 3",
      "Thứ 4",
      "Thứ 5",
      "Thứ 6",
      "Thứ 7",
    ];
    const day = days[now.getDay()];
    const dateStr = now.toLocaleDateString("vi-VN");
    const timeStr = now.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setCurrentDate(`${day}, ${dateStr} - ${timeStr}`);
  }, []);

  return (
    <header className="h-14 md:h-16 bg-gradient-to-r from-[#D90000] to-[#FF3B30] text-white flex items-center px-3 md:px-8 justify-between shrink-0 shadow-md relative z-10 transition-all duration-300">
      <div className="flex items-center gap-2 md:gap-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="text-white hover:bg-white/20"
        >
          {isSidebarOpen ? (
            <PanelLeftClose size={22} />
          ) : (
            <PanelLeftOpen size={22} />
          )}
        </Button>
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 md:gap-2">
            <Users size={16} className="opacity-90 hidden sm:block" />
            <h2 className="font-bold text-sm sm:text-base md:text-lg tracking-wide truncate">
              {getHeaderTitle()}
            </h2>
          </div>
        </div>
        <div className="hidden lg:block h-6 w-px bg-white/30 mx-2"></div>
        <div className="hidden lg:block text-sm text-white/80 italic font-medium">
          Kết nối nhân tài - Kiến tạo tương lai
        </div>
      </div>

      <div className="flex items-center gap-3 md:gap-5">
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-black/15 rounded-lg border border-white/10">
          <CalendarIcon size={16} className="text-white/80" />
          <span className="text-sm font-medium text-white/90">
            {currentDate}
          </span>
        </div>

        <Link
          href="/admin/chat"
          title="Mở trang Chat trực tuyến với ứng viên"
          className="hidden sm:flex relative items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 transition text-xs font-bold"
        >
          <MessageSquare size={17} />
          <span>Chat Ứng viên</span>
          {unreadChatCount > 0 && (
            <span className="min-w-5 h-5 px-1 rounded-full bg-yellow-400 text-red-950 font-black text-[11px] flex items-center justify-center">
              {unreadChatCount}
            </span>
          )}
        </Link>

        <Link
          href="/admin/chat"
          className="relative cursor-pointer hover:bg-white/10 p-2 rounded-full transition-colors"
          title="Thông báo tin nhắn ứng viên"
        >
          <Bell size={20} />
          {unreadChatCount > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-yellow-400 text-red-950 font-black text-[10px] rounded-full flex items-center justify-center">
              {unreadChatCount}
            </span>
          ) : (
            <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-yellow-400 border-2 border-[#E51E1A] rounded-full"></span>
          )}
        </Link>

        {installPrompt && (
          <button
            type="button"
            onClick={onInstallApp}
            title="Cài đặt App AGARI CSKH lên màn hình"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-yellow-400 hover:bg-yellow-300 text-red-950 text-xs font-black shadow-sm transition-colors"
          >
            <Download size={14} />
            <span>Cài App</span>
          </button>
        )}

        <div className="w-9 h-9 rounded-full bg-white text-[#D90000] flex items-center justify-center font-bold shadow-md ring-2 ring-white/20">
          {user?.email?.charAt(0).toUpperCase()}
        </div>

        {isConsultant && (
          <button
            type="button"
            onClick={logout}
            title="Đăng xuất"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/20 hover:bg-black/35 text-white text-xs font-bold transition-colors"
          >
            <LogOut size={15} />
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>
        )}
      </div>
    </header>
  );
}

function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, isConsultant, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!manifestLink) {
      manifestLink = document.createElement("link");
      manifestLink.rel = "manifest";
      document.head.appendChild(manifestLink);
    }
    manifestLink.href = "/admin-manifest.webmanifest";

    let appleIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
    if (!appleIcon) {
      appleIcon = document.createElement("link");
      appleIcon.rel = "apple-touch-icon";
      document.head.appendChild(appleIcon);
    }
    appleIcon.href = "/agari-cskh-icon.png";

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/admin-sw.js", { scope: "/admin" })
        .catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  const fetchUnreadSummary = useCallback(async () => {
    if (!user || pathname === "/admin/login" || pathname.startsWith("/admin/chat")) {
      return;
    }
    try {
      const res = await fetch("/api/admin/chat?summaryOnly=true");
      if (res.ok) {
        const data = await res.json();
        setUnreadChatCount(data.totalUnread || 0);
      }
    } catch {
      // ignore
    }
  }, [user, pathname]);

  useEffect(() => {
    fetchUnreadSummary();
    const interval = setInterval(fetchUnreadSummary, 15000);
    const onRead = () => fetchUnreadSummary();
    const onUnreadCount = (e: Event) => {
      const customEvent = e as CustomEvent<number>;
      if (typeof customEvent.detail === "number") {
        setUnreadChatCount(customEvent.detail);
      }
    };
    window.addEventListener("admin-chat-read", onRead);
    window.addEventListener("admin-chat-unread-count", onUnreadCount);
    return () => {
      clearInterval(interval);
      window.removeEventListener("admin-chat-read", onRead);
      window.removeEventListener("admin-chat-unread-count", onUnreadCount);
    };
  }, [fetchUnreadSummary]);

  useEffect(() => {
    if (isConsultant || window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, [pathname, isConsultant]);

  useEffect(() => {
    if (!loading) {
      if (!user && pathname !== "/admin/login") {
        router.push("/admin/login");
      } else if (user && pathname === "/admin/login") {
        router.push(isConsultant ? "/admin/chat" : "/admin");
      } else if (user && isConsultant && pathname !== "/admin/chat") {
        router.replace("/admin/chat");
      }
    }
  }, [user, isConsultant, loading, router, pathname]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-[#D90000] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium">Đang tải hệ thống...</p>
        </div>
      </div>
    );
  }

  if (!user && pathname !== "/admin/login") return null;
  if (user && pathname === "/admin/login") return null;
  if (user && isConsultant && pathname !== "/admin/chat") return null;

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] font-sans">
      <AdminSidebar
        isOpen={isSidebarOpen}
        onCloseMobile={() => {
          if (typeof window !== "undefined" && window.innerWidth < 768) {
            setIsSidebarOpen(false);
          }
        }}
        unreadChatCount={unreadChatCount}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <AdminHeader
          isSidebarOpen={isSidebarOpen}
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          unreadChatCount={unreadChatCount}
          installPrompt={installPrompt}
          onInstallApp={handleInstallApp}
        />
        <main className={`flex-1 overflow-auto p-3 md:p-8 ${isConsultant ? "pb-3" : "pb-20"}`}>
          <div className="w-full">{children}</div>
        </main>

        {/* Mobile Bottom Navigation Bar */}
        {!isConsultant && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] grid grid-cols-5 h-16">
          <Link
            href="/admin"
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
              pathname === "/admin" ? "text-[#D90000]" : "text-slate-500"
            }`}
          >
            <LayoutDashboard size={19} />
            <span>Tổng quan</span>
          </Link>
          <Link
            href="/admin/chat"
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
              pathname.startsWith("/admin/chat") ? "text-[#D90000]" : "text-slate-500"
            }`}
          >
            <div className="relative">
              <MessageSquare size={19} />
              {unreadChatCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#D90000] text-white text-[9px] font-black flex items-center justify-center">
                  {unreadChatCount}
                </span>
              )}
            </div>
            <span>Chat</span>
          </Link>
          <Link
            href="/admin/applications"
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
              pathname.startsWith("/admin/applications") ? "text-[#D90000]" : "text-slate-500"
            }`}
          >
            <Users size={19} />
            <span>Hồ sơ</span>
          </Link>
          <Link
            href="/admin/tracking"
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
              pathname.startsWith("/admin/tracking") ? "text-[#D90000]" : "text-slate-500"
            }`}
          >
            <UserCheck size={19} />
            <span>Theo dõi</span>
          </Link>
          <button
            type="button"
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-600"
          >
            <PanelLeftOpen size={19} />
            <span>Menu</span>
          </button>
        </nav>
        )}
      </div>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <AdminGuard>{children}</AdminGuard>
    </AuthProvider>
  );
}
