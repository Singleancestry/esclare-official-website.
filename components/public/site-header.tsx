"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BranchSelector } from "@/components/public/branch-selector";
import { useSelectedBranch } from "@/components/public/branch-provider";
import { trackPublicEvent } from "@/lib/analytics/public-events";
import { BUSINESS_NAME } from "@/lib/clinic/brand";

const links = [
  {
    label: "Treatments",
    href: "/treatments",
    children: [
      ["4D Diode Laser Hair Removal", "/diode-laser"],
      ["Pico Glow", "/treatments/pico-glow-face"],
      ["Facials", "/treatments#facials"],
      ["HIFU", "/treatments/7d-hifu-face"],
      ["Doctor Procedures", "/treatments#doctor-procedures"],
    ],
  },
  {
    label: "Branches",
    href: "/branches",
    children: [
      ["Naga City", "/branches/naga"],
      ["Daet", "/branches/daet"],
    ],
  },
  { label: "Promos", href: "/promos" },
  { label: "Skin Education", href: "/skin-education" },
  { label: "About", href: "/about" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { branch } = useSelectedBranch();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const disclosureRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (open) firstLinkRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setExpanded(null);
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, []);

  function closeMenu() {
    setExpanded(null);
    setOpen(false);
  }

  return (
    <header
      ref={headerRef}
      className="site-nav-enter sticky top-0 z-50 border-b border-[#D6B078]/30 bg-[#FAF4EC]/95 backdrop-blur-xl"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        if (expanded) {
          disclosureRefs.current[expanded]?.focus();
          setExpanded(null);
        } else if (open) {
          closeMenu();
          triggerRef.current?.focus();
        }
      }}
    >
      <div className="site-header-container flex h-[92px] items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="ESCLARE home"
          className="site-logo-link shrink-0 rounded-md"
          onClick={closeMenu}
        >
          <Image
            src="/images/optimized/logo/esclare-complete-transparent.png"
            alt={BUSINESS_NAME}
            width={499}
            height={313}
            sizes="(min-width: 640px) 144px, 124px"
            priority
            className="h-[72px] w-auto object-contain sm:h-[80px]"
          />
        </Link>
        <button
          ref={triggerRef}
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="public-navigation"
          onClick={() => {
            if (open) closeMenu();
            else setOpen(true);
          }}
          className="grid size-11 place-items-center rounded-lg border border-[#D6B078]/65 text-[#59141D] lg:hidden"
        >
          {open ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
        <nav
          id="public-navigation"
          aria-label="Main navigation"
          className={`absolute inset-x-0 top-full max-h-[calc(100dvh-92px)] overflow-y-auto border-b border-[#D6B078]/35 bg-[#FAF4EC] px-6 py-4 lg:static lg:flex lg:max-h-none lg:flex-1 lg:items-center lg:justify-end lg:gap-4 lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 xl:gap-6 ${open ? "block" : "hidden"}`}
        >
          {links.map((item, index) => {
            const isExpanded = expanded === item.href;
            const submenuId = `public-submenu-${index}`;
            return (
              <div
                key={item.href}
                className="relative border-b border-[#D6B078]/35 lg:border-0"
                onBlur={(event) => {
                  if (isExpanded && !event.currentTarget.contains(event.relatedTarget))
                    setExpanded(null);
                }}
              >
                <div className="flex items-center justify-between">
                  <Link
                    ref={index === 0 ? firstLinkRef : undefined}
                    href={item.href}
                    aria-current={pathname === item.href ? "page" : undefined}
                    onClick={closeMenu}
                    className="public-link min-h-12 content-center whitespace-nowrap py-3 font-semibold text-[#59141D] lg:text-sm"
                  >
                    {item.label}
                  </Link>
                  {"children" in item && (
                    <button
                      ref={(element) => {
                        disclosureRefs.current[item.href] = element;
                      }}
                      type="button"
                      aria-label={`${item.label} links`}
                      aria-expanded={isExpanded}
                      aria-controls={submenuId}
                      onClick={() => setExpanded(isExpanded ? null : item.href)}
                      className="grid size-11 shrink-0 place-items-center rounded-md text-[#59141D] hover:bg-white focus-visible:bg-white lg:w-8"
                    >
                      <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className={isExpanded ? "rotate-180" : ""}
                      />
                    </button>
                  )}
                </div>
                {"children" in item && (
                  <ul
                    id={submenuId}
                    hidden={!isExpanded}
                    className="bg-[#FAF4EC] pb-2 pl-4 lg:absolute lg:left-0 lg:top-full lg:w-72 lg:border lg:border-[#D6B078]/45 lg:p-2 lg:shadow-lg"
                  >
                    {item.children.map(([label, href]) => (
                      <li key={href}>
                        <Link
                          href={href as Route}
                          onClick={closeMenu}
                          className="block min-h-11 px-3 py-3 text-sm text-[#59141D] hover:bg-white focus-visible:bg-white"
                        >
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
          <Link
            href={`/appointment-request?branch=${branch.code}`}
            onClick={() => {
              trackPublicEvent("booking_button_clicked", { branch: branch.code, route: pathname });
              closeMenu();
            }}
            className="luxury-button mt-5 whitespace-nowrap lg:mt-0"
          >
            Request a Visit
          </Link>
          <div className="my-4 lg:hidden 2xl:my-0 2xl:block">
            <BranchSelector />
          </div>
        </nav>
      </div>
    </header>
  );
}
