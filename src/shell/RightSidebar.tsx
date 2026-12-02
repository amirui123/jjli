import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronRight, Github, Menu, Search, Settings2, X } from "lucide-react";
import { ROUTES, navigate, useRouter, type RouteMeta } from "../lib/router";
import { ACCENTS, useAppSettings } from "../lib/store";
import { SIDEBAR_COPY, SIDEBAR_GROUPS, SIDEBAR_WIDTHS, TOPBAR_COPY } from "./nav";
import { NavGlyph } from "./NavGlyphs";
import { BrandLogo } from "./BrandLogo";
import { cn } from "../ui/kit";
import { soundEngine } from "../engines/soundEngine";

export type UtilityPopover = "appearance" | null;

interface RightSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  utilityOpen: UtilityPopover;
  onToggleUtility: () => void;
  onOpenSearch: () => void;
}

const ROUTE_MAP = new Map(ROUTES.map((r) => [r.id, r]));

const SIDEBAR_SPRING = {
  type: "spring" as const,
  stiffness: 360,
  damping: 34,
  mass: 0.78,
};

/** Single navigation item inside the right sidebar or mobile drawer. */
const SidebarNavButton: React.FC<{
  route: RouteMeta;
  active: boolean;
  collapsed: boolean;
  sound: boolean;
  onSelect: () => void;
}> = ({ route, active, collapsed, sound, onSelect }) => {
  const [hovered, setHovered] = useState(false);
  const reduced = useReducedMotion();

  return (
    <div className="relative">
      <motion.button
        type="button"
        data-route-id={route.id}
        aria-current={active ? "page" : undefined}
        aria-label={route.labelFa}
        onMouseEnter={() => {
          setHovered(true);
          if (sound && soundEngine.isUnlocked()) soundEngine.playTick(0.75);
        }}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        whileHover={reduced || collapsed ? undefined : { x: -3 }}
        whileTap={reduced ? undefined : { scale: 0.97 }}
        transition={{ type: "spring", stiffness: 420, damping: 28 }}
        onClick={() => {
          if (sound) soundEngine.playSnap();
          navigate(route.path);
          onSelect();
        }}
        className={cn(
          "group relative flex w-full items-center gap-2.5 rounded-xl border px-[10px] py-1.5 text-start transition-colors duration-150",
          active
            ? "border-transparent text-white"
            : "border-transparent text-zinc-400 hover:text-zinc-100"
        )}
      >
        {/* Subtle hover trail aura when not active */}
        {!active && hovered && (
          <motion.span
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 rounded-xl border border-white/[0.08] bg-gradient-to-l from-white/[0.06] via-white/[0.02] to-transparent"
          />
        )}

        {active && (
          <motion.span
            layoutId={collapsed ? undefined : "sidebar-active-pill"}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            aria-hidden
            className="absolute inset-0 rounded-xl border bg-gradient-to-l"
            style={{
              borderColor: `${route.accent}48`,
              backgroundImage: `linear-gradient(270deg, ${route.accent}20, rgba(16,19,28,0.6) 85%)`,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.09), 0 8px 22px -12px ${route.accent}75`,
            }}
          />
        )}

        {/* Active right-edge focal pip (RTL anchor) */}
        {active && !collapsed && (
          <motion.span
            aria-hidden
            layoutId="sidebar-active-pip"
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="absolute start-1 top-1/2 z-10 h-4 w-[2.5px] -translate-y-1/2 rounded-full"
            style={{ backgroundColor: route.accent, boxShadow: `0 0 10px ${route.accent}` }}
          />
        )}

        {/* Bespoke Animated SVG Glyph */}
        <span
          className={cn(
            "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150",
            active
              ? "border-white/15 bg-black/40"
              : "border-white/[0.06] bg-white/[0.025] group-hover:border-white/20 group-hover:bg-white/[0.06]"
          )}
          style={hovered && !active ? { boxShadow: `0 0 16px -6px ${route.accent}80` } : undefined}
        >
          <NavGlyph routeId={route.id} hovered={hovered} active={active} accent={route.accent} />
        </span>

        {!collapsed && (
          <span className="relative z-10 min-w-0 flex-1">
            <span
              className={cn(
                "block truncate text-[12px] leading-tight transition-colors duration-150",
                active ? "font-bold text-white" : "font-medium"
              )}
            >
              {route.labelFa}
            </span>
          </span>
        )}
      </motion.button>

      {/* Instant floating tooltip when collapsed */}
      <AnimatePresence>
        {collapsed && hovered && (
          <motion.div
            initial={{ opacity: 0, x: 6, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 6, scale: 0.96 }}
            transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
            className="pointer-events-none fixed start-[78px] z-[90] -mt-8 hidden w-max max-w-[200px] items-center gap-2 rounded-xl border border-white/12 bg-[#0B0D14]/96 px-3 py-1.5 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.95)] backdrop-blur-xl lg:flex"
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: route.accent }}
            />
            <span className="text-[11.5px] font-bold text-white">{route.labelFa}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/**
 * Compact Collapsible RTL Right Sidebar for Workspaces paired with a circular
 * collapse toggle mounted directly onto the vertical divider line at constant
 * vertical position, plus mobile/tablet slide-over RTL drawer (<1024px).
 */
export const RightSidebar: React.FC<RightSidebarProps> = ({
  collapsed,
  onToggleCollapse,
  utilityOpen,
  onToggleUtility,
  onOpenSearch,
}) => {
  const { meta } = useRouter();
  const { settings, update, accent } = useAppSettings();
  const reduced = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [brandHovered, setBrandHovered] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleCollapsed = () => {
    if (settings.sound) soundEngine.playTick(0.95);
    onToggleCollapse();
  };

  const renderNavGroups = (isCollapsed: boolean, closeDrawer: () => void) => (
    <nav
      aria-label={SIDEBAR_COPY.navLabel}
      className="flex-1 space-y-3.5 overflow-y-auto px-2 py-3 studio-scroll"
    >
      {SIDEBAR_GROUPS.map((group, gIdx) => (
        <div key={group.id} className="space-y-1">
          <div className="flex h-5 items-center px-2">
            {!isCollapsed ? (
              <span className="truncate text-[10px] font-semibold tracking-wide text-zinc-500">
                {group.labelFa}
              </span>
            ) : gIdx > 0 ? (
              <span aria-hidden className="block h-px w-full bg-white/[0.06]" />
            ) : (
              <span aria-hidden className="mx-auto block h-1 w-1 rounded-full bg-white/15" />
            )}
          </div>
          <div className="space-y-1">
            {group.routes.map((routeId) => {
              const r = ROUTE_MAP.get(routeId);
              if (!r) return null;
              return (
                <SidebarNavButton
                  key={r.id}
                  route={r}
                  active={meta.id === r.id}
                  collapsed={isCollapsed}
                  sound={settings.sound}
                  onSelect={closeDrawer}
                />
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const utilityButtonBase =
    "relative flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-white active:scale-[0.97]";

  return (
    <>
      {/* ── DESKTOP COMPACT COLLAPSIBLE RIGHT SIDEBAR ─────────────────────── */}
      <motion.aside
        aria-label="نوار کناری استودیوها"
        initial={false}
        animate={{ width: collapsed ? SIDEBAR_WIDTHS.collapsed : SIDEBAR_WIDTHS.expanded }}
        transition={reduced ? { duration: 0 } : SIDEBAR_SPRING}
        className="sticky top-0 z-40 hidden h-[100dvh] shrink-0 flex-col overflow-visible border-e border-white/[0.08] bg-[#08090E]/96 backdrop-blur-2xl lg:flex"
      >
        {/* Circular Collapse Toggle Straddling the Vertical Divider at Fixed Top Y */}
        <motion.button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? SIDEBAR_COPY.expand : SIDEBAR_COPY.collapse}
          aria-expanded={!collapsed}
          title={collapsed ? SIDEBAR_COPY.expand : SIDEBAR_COPY.collapse}
          whileHover={reduced ? undefined : { scale: 1.12 }}
          whileTap={reduced ? undefined : { scale: 0.9 }}
          className="absolute -end-3.5 top-5 z-50 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-[#0C0F18] text-zinc-300 shadow-[0_6px_18px_rgba(0,0,0,0.85)] transition-colors hover:border-[color:var(--accent)]/65 hover:bg-[#131826] hover:text-white"
        >
          <motion.span
            animate={reduced ? undefined : { rotate: collapsed ? 180 : 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            className="flex items-center justify-center"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </motion.span>
        </motion.button>

        {/* Top Brand Row — anchored start X keeps BrandLogo dead-center in 68px collapsed mode */}
        <div className="flex shrink-0 items-center border-b border-white/[0.06] px-2 py-3.5">
          <button
            type="button"
            onMouseEnter={() => setBrandHovered(true)}
            onMouseLeave={() => setBrandHovered(false)}
            onClick={() => {
              if (settings.sound) soundEngine.playSnap();
              navigate("/");
            }}
            aria-label={TOPBAR_COPY.brandName}
            className="group flex min-w-0 items-center gap-2.5 px-2 text-start"
          >
            <BrandLogo size="sm" active={brandHovered} />
            {!collapsed && (
              <span className="truncate text-[13px] font-bold leading-tight text-white transition-colors group-hover:text-[color:var(--accent)]">
                {SIDEBAR_COPY.brandTitle}
              </span>
            )}
          </button>
        </div>

        {/* Grouped Navigation Links */}
        {renderNavGroups(collapsed, () => {})}

        {/* Bottom Workspace Utilities Zone (Unified Appearance+Color & Search) */}
        <div className="shrink-0 space-y-1.5 border-t border-white/[0.07] bg-[#06070B]/75 p-2">
          <button
            type="button"
            onClick={() => {
              if (settings.sound) soundEngine.playTick(1);
              onOpenSearch();
            }}
            aria-label={TOPBAR_COPY.searchHint}
            title={`${TOPBAR_COPY.searchHint} (⌘K)`}
            className={cn(
              utilityButtonBase,
              collapsed ? "h-9 w-full justify-center px-0" : "h-9 w-full px-2.5"
            )}
          >
            <Search className="h-3.5 w-3.5 shrink-0 text-[color:var(--accent)]" />
            {!collapsed && (
              <>
                <span className="text-[11.5px] font-medium">{TOPBAR_COPY.search}</span>
                <kbd className="ms-auto rounded border border-white/10 bg-black/50 px-1.5 py-0.5 font-mono text-[9px] leading-none text-zinc-400">
                  ⌘K
                </kbd>
              </>
            )}
          </button>

          <div className={cn("flex gap-1.5", collapsed ? "flex-col" : "items-center")}>
            <button
              type="button"
              onClick={onToggleUtility}
              aria-label={TOPBAR_COPY.appearance}
              aria-expanded={utilityOpen === "appearance"}
              title={TOPBAR_COPY.appearance}
              className={cn(
                utilityButtonBase,
                "h-9",
                collapsed ? "w-full justify-center px-0" : "flex-1 px-2.5",
                utilityOpen === "appearance" &&
                  "border-[color:var(--accent)]/50 bg-[color:var(--accent)]/14 text-white"
              )}
            >
              <Settings2 className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && (
                <>
                  <span className="truncate text-[11.5px]">{SIDEBAR_COPY.appearanceLabel}</span>
                  <span
                    aria-hidden
                    className="ms-auto h-2.5 w-2.5 shrink-0 rounded-full shadow-[0_0_8px_currentColor]"
                    style={{ backgroundColor: accent.hex, color: accent.hex }}
                  />
                </>
              )}
              {collapsed && (
                <span
                  aria-hidden
                  className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ring-[#0A0C12]"
                  style={{ backgroundColor: accent.hex, boxShadow: `0 0 8px ${accent.hex}` }}
                />
              )}
            </button>

            {!collapsed && (
              <a
                href="https://github.com/amirui123/jjli"
                target="_blank"
                rel="noreferrer noopener"
                aria-label={TOPBAR_COPY.github}
                title={TOPBAR_COPY.github}
                className={cn(utilityButtonBase, "h-9 w-9 shrink-0 justify-center")}
              >
                <Github className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </motion.aside>

      {/* ── MOBILE / TABLET FLOATING RTL DRAWER LAUNCHER (<1024px) ────────── */}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-40 flex items-center justify-between px-3 lg:hidden">
        <button
          type="button"
          onClick={() => {
            if (settings.sound) soundEngine.playSnap();
            setMobileOpen(true);
          }}
          aria-label={SIDEBAR_COPY.mobileMenuLabel}
          aria-expanded={mobileOpen}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-2xl border border-white/[0.12] bg-[#0A0C12]/92 px-3 py-2 text-[12px] font-bold text-white shadow-[0_12px_32px_-8px_rgba(0,0,0,0.85)] backdrop-blur-xl active:scale-95"
        >
          <BrandLogo size="sm" className="h-6 w-6 rounded-lg" />
          <span>{meta.shortFa}</span>
          <Menu className="h-3.5 w-3.5 text-zinc-400" />
        </button>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (settings.sound) soundEngine.playTick(1);
              onOpenSearch();
            }}
            aria-label={TOPBAR_COPY.searchHint}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.12] bg-[#0A0C12]/92 text-[color:var(--accent)] backdrop-blur-xl active:scale-95"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleUtility}
            aria-label={TOPBAR_COPY.appearance}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.12] bg-[#0A0C12]/92 text-zinc-200 backdrop-blur-xl active:scale-95"
          >
            <Settings2 className="h-4 w-4" />
            <span
              className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full"
              style={{ backgroundColor: accent.hex }}
            />
          </button>
        </div>
      </div>

      {/* ── MOBILE RTL SLIDE-OVER RIGHT DRAWER ────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={SIDEBAR_COPY.mobileMenuLabel}
            className="fixed inset-0 z-[85] flex justify-start bg-black/75 backdrop-blur-md lg:hidden"
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-[min(18rem,84vw)] flex-col border-e border-white/15 bg-[#090B11] shadow-[-24px_0_64px_rgba(0,0,0,0.95)]"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <BrandLogo size="sm" />
                  <div className="text-[13px] font-bold text-white">{SIDEBAR_COPY.brandTitle}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label={SIDEBAR_COPY.closeMobileMenu}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {renderNavGroups(false, () => setMobileOpen(false))}

              <div className="border-t border-white/[0.08] p-3">
                <div className="mb-2 text-[10.5px] font-semibold text-zinc-400">
                  کالیبراسیون سریع رنگ پلتفرم
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playSnap();
                        update({ accent: a.id, customAccent: null });
                      }}
                      className={cn(
                        "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px]",
                        settings.accent === a.id && !settings.customAccent
                          ? "border-white/35 bg-white/10 text-white"
                          : "border-white/10 text-zinc-400"
                      )}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ background: a.hex }} />
                      {a.labelFa}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
