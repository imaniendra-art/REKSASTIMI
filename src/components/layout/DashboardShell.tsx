"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { Role } from "@/types/roles";
import { roleMenu } from "@/lib/dashboard-data";
import { roleLabels } from "@/lib/roles";
import { ThemeSelector } from "@/components/theme/ThemeSelector";
import { FeedbackProvider } from "@/components/dashboard/FeedbackProvider";
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconGlobe,
  IconLock,
  IconMenu,
  renderMenuSvg,
} from "@/components/dashboard/DashboardIcons";

type DashboardShellProps = {
  children: ReactNode;
  user: {
    name: string;
    role: Role;
    isPaymentLocked?: boolean;
  };
};

function IconLogout() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export function DashboardShell({ children, user }: DashboardShellProps) {
  const pathname = usePathname();
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setIsMobileDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMobileDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileDrawerOpen]);

  const toggleMenu = (label: string, currentlyExpanded: boolean) => {
    setExpandedMenus((prev) => ({ ...prev, [label]: !currentlyExpanded }));
  };

  const navItems = roleMenu[user.role] ?? [];
  const currentTopMenu = navItems
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const currentChildMenu = navItems
    .flatMap((item) => (item.children ?? []).map((child) => ({ child, parent: item })))
    .filter(({ child }) => pathname === child.href || pathname.startsWith(`${child.href}/`))
    .sort((a, b) => b.child.href.length - a.child.href.length)[0];

  const pageTitle = currentChildMenu?.child.label ?? currentTopMenu?.label ?? "Panel REKSA STIMI";
  const parentTitle = currentChildMenu?.parent.label ?? null;

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const renderSidebarContent = (isMobile = false) => {
    const collapsed = isSidebarCollapsed && !isMobile;

    return (
      <div style={{ display: "flex", flexDirection: "column", height: "100%", width: "100%" }}>
        {/* Brand Header */}
        <div
          style={{
            height: 64,
            padding: collapsed ? "0 12px" : "0 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            gap: 8,
            borderBottom: "1px solid var(--sidebar-border)",
            flexShrink: 0,
          }}
        >
          <Link
            href="/dashboard"
            onClick={() => {
              if (isMobile) setIsMobileDrawerOpen(false);
            }}
            style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", minWidth: 0 }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "#ffffff",
                border: "1px solid var(--md-outline-variant)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                padding: 3,
                flexShrink: 0,
              }}
            >
              <img
                src="/logo_stimi.png"
                alt="Logo STIMI YAPMI Makassar"
                width={30}
                height={30}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            </div>
            {!collapsed && (
              <div style={{ minWidth: 0, lineHeight: 1.2 }}>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 800,
                    letterSpacing: "-0.02em",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  <span style={{ color: "var(--md-primary)" }}>REKSA</span>{" "}
                  <span style={{ color: "var(--md-on-surface)" }}>STIMI YAPMI</span>
                </div>
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: "var(--md-on-surface-variant)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {roleLabels[user.role] ?? "Portal RPL"}
                </div>
              </div>
            )}
          </Link>

          {isMobile && (
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(false)}
              aria-label="Tutup menu navigasi"
              style={{
                background: "var(--md-surface-2)",
                border: "1px solid var(--md-outline-variant)",
                color: "var(--md-on-surface)",
                borderRadius: 10,
                width: 34,
                height: 34,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <IconClose size={16} />
            </button>
          )}
        </div>

        {/* Nav Menu Items */}
        <nav
          aria-label="Menu utama dashboard"
          style={{
            flex: 1,
            overflowY: "auto",
            padding: collapsed ? "12px 10px" : "12px 12px",
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          {navItems.map((item) => {
            const isExactActive = pathname === item.href;
            const hasChildren = Boolean(item.children && item.children.length > 0);
            const hasActiveChild = Boolean(
              item.children?.some((child) => pathname === child.href || pathname.startsWith(`${child.href}/`))
            );
            const isItemActive =
              isExactActive ||
              (!hasChildren && !currentChildMenu && currentTopMenu?.href === item.href);
            const isExpanded = expandedMenus[item.label] ?? (hasActiveChild || isItemActive);

            const isLocked = Boolean(
              user.role === "mahasiswa" &&
                user.isPaymentLocked &&
                item.href !== "/dashboard/mahasiswa" &&
                item.href !== "/dashboard/mahasiswa/keuangan"
            );

            const isKeuanganPending = Boolean(
              user.role === "mahasiswa" &&
                user.isPaymentLocked &&
                item.href === "/dashboard/mahasiswa/keuangan"
            );

            return (
              <div key={item.label} style={{ marginBottom: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
                  {isLocked ? (
                    <div
                      title={`${item.label} (Terkunci: Selesaikan pembayaran pendaftaran)`}
                      style={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: collapsed ? "center" : "space-between",
                        padding: collapsed ? "10px" : "9px 12px",
                        borderRadius: 10,
                        color: "var(--md-on-surface-variant)",
                        opacity: 0.45,
                        cursor: "not-allowed",
                        fontSize: 13,
                        fontWeight: 600,
                        userSelect: "none",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <span style={{ display: "flex", flexShrink: 0 }}>{renderMenuSvg(item.label, 17)}</span>
                        {!collapsed && <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</span>}
                      </div>
                      {!collapsed && <IconLock size={13} />}
                    </div>
                  ) : (
                    <Link
                      href={item.href}
                      onClick={() => {
                        if (!hasChildren && isMobile) setIsMobileDrawerOpen(false);
                      }}
                      title={item.label}
                      className={isItemActive ? undefined : "dashboard-nav-item"}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: collapsed ? "center" : "space-between",
                        padding: collapsed ? "10px" : "9px 12px",
                        borderRadius: 10,
                        textDecoration: "none",
                        background: isItemActive
                          ? "var(--md-primary)"
                          : hasActiveChild
                          ? "var(--md-primary-container)"
                          : "transparent",
                        color: isItemActive
                          ? "var(--md-on-primary)"
                          : hasActiveChild
                          ? "var(--md-on-primary-container)"
                          : "var(--md-on-surface-variant)",
                        fontWeight: isItemActive ? 700 : hasActiveChild ? 700 : 600,
                        fontSize: 13,
                        transition: "background-color 150ms ease, color 150ms ease",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <span style={{ display: "flex", flexShrink: 0 }}>{renderMenuSvg(item.label, 17)}</span>
                        {!collapsed && (
                          <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {item.label}
                          </span>
                        )}
                      </div>
                      {isKeuanganPending && !collapsed && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            background: "var(--md-primary)",
                            color: "var(--md-on-primary)",
                            padding: "2px 6px",
                            borderRadius: 6,
                          }}
                        >
                          Wajib
                        </span>
                      )}
                    </Link>
                  )}

                  {hasChildren && !collapsed && (
                    <button
                      type="button"
                      onClick={() => toggleMenu(item.label, isExpanded)}
                      aria-label={isExpanded ? `Ciutkan ${item.label}` : `Perluas ${item.label}`}
                      aria-expanded={isExpanded}
                      className="dashboard-nav-toggle"
                      style={{
                        background: "transparent",
                        border: "none",
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--md-on-surface-variant)",
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          display: "flex",
                          transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 160ms ease",
                        }}
                      >
                        <IconChevronDown size={14} />
                      </span>
                    </button>
                  )}
                </div>

                {hasChildren && isExpanded && !collapsed && (
                  <div
                    style={{
                      marginLeft: 20,
                      paddingLeft: 12,
                      paddingTop: 3,
                      paddingBottom: 4,
                      borderLeft: "1px solid var(--md-outline-variant)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                    }}
                  >
                    {item.children!.map((child) => {
                      const childActive = pathname === child.href || pathname.startsWith(`${child.href}/`);
                      return (
                        <Link
                          key={child.label}
                          href={child.href}
                          onClick={() => {
                            if (isMobile) setIsMobileDrawerOpen(false);
                          }}
                          className={childActive ? undefined : "dashboard-subnav-item"}
                          style={{
                            padding: "7px 10px",
                            borderRadius: 8,
                            textDecoration: "none",
                            fontSize: 12.5,
                            fontWeight: childActive ? 700 : 500,
                            color: childActive ? "var(--md-primary)" : "var(--md-on-surface-variant)",
                            background: childActive ? "var(--md-primary-container)" : "transparent",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {child.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* User Profile & Single Logout Footer */}
        <div
          style={{
            padding: collapsed ? "12px 10px" : "12px 14px",
            borderTop: "1px solid var(--sidebar-border)",
            display: "flex",
            flexDirection: collapsed ? "column" : "row",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            gap: 8,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: collapsed ? "center" : "flex-start",
              gap: 10,
              minWidth: 0,
              flex: collapsed ? "none" : 1,
            }}
          >
            <div
              title={`${user.name} (${roleLabels[user.role] ?? user.role})`}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: "var(--md-primary-container)",
                color: "var(--md-on-primary-container)",
                border: "1px solid var(--md-outline)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 12,
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            {!collapsed && (
              <div style={{ minWidth: 0 }}>
                <p
                  style={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: "var(--md-on-surface)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    margin: 0,
                  }}
                >
                  {user.name}
                </p>
                <p
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    color: "var(--md-on-surface-variant)",
                    margin: 0,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {roleLabels[user.role] ?? user.role}
                </p>
              </div>
            )}
          </div>

          <Link
            href="/logout"
            title="Keluar dari Sistem"
            aria-label="Keluar dari Sistem"
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              border: "1px solid var(--md-outline-variant)",
              background: "var(--md-surface-1)",
              color: "var(--md-error)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textDecoration: "none",
              flexShrink: 0,
              transition: "background-color 150ms ease, border-color 150ms ease",
            }}
          >
            <IconLogout />
          </Link>
        </div>
      </div>
    );
  };

  return (
    <FeedbackProvider>
      <div
        className="dashboard-shell"
        style={{
          minHeight: "100vh",
          backgroundColor: "var(--md-surface)",
          color: "var(--md-on-surface)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Desktop Docked Sidebar */}
        <aside
          className="hidden lg:flex"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            bottom: 0,
            width: isSidebarCollapsed ? 72 : 260,
            backgroundColor: "var(--sidebar-bg)",
            borderRight: "1px solid var(--sidebar-border)",
            zIndex: 40,
            transition: "width 200ms ease",
            overflow: "hidden",
          }}
        >
          {renderSidebarContent(false)}
        </aside>

        {/* Mobile Drawer Overlay */}
        {isMobileDrawerOpen && (
          <div
            onClick={() => setIsMobileDrawerOpen(false)}
            aria-hidden="true"
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(4, 15, 34, 0.52)",
              backdropFilter: "blur(3px)",
              zIndex: 998,
            }}
          />
        )}
        <aside
          className="lg:hidden"
          aria-label="Navigasi seluler"
          style={{
            position: "fixed",
            top: 0,
            bottom: 0,
            left: isMobileDrawerOpen ? 0 : -290,
            width: 276,
            maxWidth: "85vw",
            backgroundColor: "var(--sidebar-bg)",
            borderRight: "1px solid var(--sidebar-border)",
            boxShadow: isMobileDrawerOpen ? "var(--md-shadow-3)" : "none",
            zIndex: 999,
            transition: "left 220ms ease",
            overflow: "hidden",
          }}
        >
          {renderSidebarContent(true)}
        </aside>

        {/* Main Content Wrapper */}
        <div
          className={`dashboard-main-wrapper w-full ${
            isSidebarCollapsed ? "sidebar-collapsed" : "sidebar-expanded"
          }`}
        >
          {/* Flat Sticky Topbar */}
          <header
            style={{
              height: 64,
              padding: "0 20px",
              backgroundColor: "var(--header-bg)",
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              borderBottom: "1px solid var(--header-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              position: "sticky",
              top: 0,
              zIndex: 30,
            }}
          >
            {/* Left: Mobile Hamburger / Desktop Collapse + Breadcrumb Title */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(true)}
                aria-label="Buka menu navigasi"
                className="inline-flex lg:hidden"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  border: "1px solid var(--md-outline-variant)",
                  background: "var(--md-surface-1)",
                  color: "var(--md-on-surface)",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <IconMenu size={18} />
              </button>

              <button
                type="button"
                onClick={() => setIsSidebarCollapsed((prev) => !prev)}
                title={isSidebarCollapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
                aria-label={isSidebarCollapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
                className="hidden lg:inline-flex"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  border: "1px solid var(--md-outline-variant)",
                  background: "var(--md-surface-1)",
                  color: "var(--md-on-surface-variant)",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                {isSidebarCollapsed ? <IconChevronRight size={15} /> : <IconChevronLeft size={15} />}
              </button>

              <nav aria-label="Breadcrumb" style={{ minWidth: 0, display: "flex", alignItems: "center", gap: 6 }}>
                {parentTitle && (
                  <>
                    <span
                      className="hidden sm:inline"
                      style={{
                        fontSize: 13,
                        fontWeight: 400,
                        color: "var(--md-on-surface-variant)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {parentTitle}
                    </span>
                    <span className="hidden sm:inline-flex" style={{ color: "var(--md-outline)" }}>
                      <IconChevronRight size={13} />
                    </span>
                  </>
                )}
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: parentTitle ? "var(--md-on-surface)" : "var(--md-on-surface-variant)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {pageTitle}
                </span>
              </nav>
            </div>

            {/* Right: Web Publik + Theme Toggle */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <Link
                href="/"
                target="_blank"
                title="Kunjungi Portal Publik REKSA di Tab Baru"
                style={{
                  height: 40,
                  padding: "0 12px",
                  borderRadius: 10,
                  border: "1px solid var(--md-outline-variant)",
                  background: "var(--md-surface-1)",
                  color: "var(--md-on-surface)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  textDecoration: "none",
                  fontSize: 12.5,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                <IconGlobe size={15} style={{ color: "var(--md-primary)" }} />
                <span className="hidden sm:inline">Web Publik</span>
              </Link>

              <ThemeSelector />
            </div>
          </header>

          {/* Main Page Content */}
          <main
            className="dashboard-main"
            style={{
              flex: 1,
              padding: "24px 20px 32px 20px",
              width: "100%",
              maxWidth: 1440,
              margin: "0 auto",
              boxSizing: "border-box",
            }}
          >
            {children}
          </main>

          {/* Clean Flat Footer */}
          <footer
            style={{
              marginTop: "auto",
              padding: "14px 20px",
              borderTop: "1px solid var(--md-outline-variant)",
              backgroundColor: "var(--md-surface-1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
              fontSize: 12,
              fontWeight: 500,
              color: "var(--md-on-surface-variant)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ color: "var(--md-primary)", fontWeight: 700 }}>REKSA</span>
              <span aria-hidden="true">·</span>
              <span>Rekognisi Evaluasi dan Konversi Akademik</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span>PUSDATIN</span>
              <span aria-hidden="true">·</span>
              <span style={{ fontWeight: 600, color: "var(--md-on-surface)" }}>STIMI YAPMI Makassar</span>
            </div>
          </footer>
        </div>
      </div>
    </FeedbackProvider>
  );
}
