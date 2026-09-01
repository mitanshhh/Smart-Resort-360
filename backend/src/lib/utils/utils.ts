import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "INR", locale = "en-IN"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  });
}

export function formatTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return `${formatDate(d)} at ${formatTime(d)}`;
}

export function timeAgo(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return formatDate(d);
}

export function generateIdempotencyKey(): string {
  return `idem_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length - 3) + "...";
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getInitials(firstName: string, lastName: string): string {
  return (firstName[0] + lastName[0]).toUpperCase();
}

export function getRoomStatusColor(status: string): string {
  switch (status) {
    case "AVAILABLE": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    case "OCCUPIED": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
    case "CHECKOUT_PENDING": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
    case "CLEANING": return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
    case "INSPECTION": return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
  }
}

export function getRequestStatusColor(status: string): string {
  switch (status) {
    case "PENDING": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
    case "ACCEPTED": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
    case "IN_PROGRESS": return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
    case "COMPLETED": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    case "CANCELLED": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
  }
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case "LOW": return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
    case "NORMAL": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
    case "HIGH": return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
    case "URGENT": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
  }
}

export function getSessionStatusColor(status: string): string {
  switch (status) {
    case "ACTIVE": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    case "CREATED": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
    case "REVOKED": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
    case "EXPIRED": return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
  }
}

export function getStayStatusColor(status: string): string {
  switch (status) {
    case "RESERVED": return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
    case "CHECKED_IN": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
    case "ACTIVE": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    case "CHECKED_OUT": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
    case "CLOSED": return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
  }
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}
