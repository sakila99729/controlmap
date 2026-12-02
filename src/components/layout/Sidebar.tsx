"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  name: string;
  href: string;
  exact?: boolean;
  icon: (isActive: boolean) => React.ReactNode;
}

const navItems: NavItem[] = [
  {
    name: "Home",
    href: "/dashboard",
    exact: true,
    icon: (isActive: boolean) => (
      <svg
        className={`w-5 h-5 transition-colors ${
          isActive ? "text-purple-700" : "text-gray-500 group-hover:text-purple-700"
        }`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
        />
      </svg>
    ),
  },
  {
    name: "Organizations",
    href: "/dashboard/organizations",
    exact: false,
    icon: (isActive: boolean) => (
      <svg
        className={`w-5 h-5 transition-colors ${
          isActive ? "text-purple-700" : "text-gray-500 group-hover:text-purple-700"
        }`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
        />
      </svg>
    ),
  },
  {
    name: "Users",
    href: "/dashboard/users",
    exact: false,
    icon: (isActive: boolean) => (
      <svg
        className={`w-5 h-5 transition-colors ${
          isActive ? "text-purple-700" : "text-gray-500 group-hover:text-purple-700"
        }`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
    ),
  },
];

interface SidebarProps {
  isCollapsed?: boolean;
  setIsCollapsed?: (val: boolean) => void;
}

export function Sidebar({ isCollapsed = false, setIsCollapsed = () => {} }: SidebarProps = {}) {
  const pathname = usePathname();

  const isLinkActive = (item: NavItem): boolean => {
    if (!pathname) return false;
    if (item.exact) {
      return pathname === item.href;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <aside className={`fixed left-0 top-0 h-screen bg-white border-r border-gray-200 flex flex-col z-20 transition-all duration-300 ${isCollapsed ? 'w-16' : 'w-64'}`}>
      {/* Brand Logo Header */}
      <div className={`p-4 flex items-center ${isCollapsed ? 'justify-center' : 'gap-2'} border-b border-gray-200 h-16`}>
        <div className="w-8 h-8 bg-purple-700 rounded-lg flex items-center justify-center text-white font-bold shrink-0 shadow-sm">
          C
        </div>
        {!isCollapsed && (
          <>
            <span className="font-semibold text-lg text-gray-900 whitespace-nowrap overflow-hidden">ControlMap</span>
            <span className="bg-purple-100 text-purple-700 border border-purple-200 text-xs px-2 py-0.5 rounded ml-auto font-medium shrink-0">
              PRO
            </span>
          </>
        )}
      </div>

      {/* Main Navigation Links */}
      <nav
        className="flex-1 p-4 space-y-1 overflow-y-auto overflow-x-hidden"
        aria-label="Sidebar Navigation"
      >
        <div className={`text-xs font-semibold text-gray-400 mb-2 mt-4 uppercase tracking-wider ${isCollapsed ? 'text-center' : ''}`}>
          {isCollapsed ? '...' : 'Dashboard'}
        </div>
        {navItems.map((item) => {
          const active = isLinkActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.name : undefined}
              aria-current={active ? "page" : undefined}
              className={`flex items-center ${isCollapsed ? 'justify-center px-0' : 'gap-3 px-3'} py-2.5 rounded-lg font-medium text-sm transition-all group ${
                active
                  ? "bg-purple-50 text-purple-700 font-semibold border-l-4 border-purple-700 shadow-xs"
                  : "text-gray-600 hover:bg-purple-50 hover:text-purple-700 border-l-4 border-transparent"
              }`}
            >
              <div className="shrink-0">{item.icon(active)}</div>
              {!isCollapsed && <span className="whitespace-nowrap overflow-hidden">{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Collapse Menu Footer Button */}
      <div className="p-4 border-t border-gray-200">
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`flex items-center ${isCollapsed ? 'justify-center px-0' : 'gap-3 px-3'} py-2 text-gray-600 hover:bg-purple-50 hover:text-purple-700 rounded-lg font-medium text-sm w-full transition-colors cursor-pointer`}
          title={isCollapsed ? 'Expand Menu' : 'Collapse Menu'}
        >
          <svg
            className={`w-5 h-5 shrink-0 transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
            />
          </svg>
          {!isCollapsed && <span className="whitespace-nowrap overflow-hidden">Collapse Menu</span>}
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
