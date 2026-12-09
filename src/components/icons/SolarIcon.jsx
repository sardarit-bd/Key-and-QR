"use client";

import { Icon } from "@iconify/react";
import { SOLAR_COLLECTION, ensureSolarIconsRegistered } from "./solarRegistry";

ensureSolarIconsRegistered();

/**
 * Centralized Solar Icon Component (Iconify Solar Icon Set)
 *
 * - Defaults to Solar Linear (`solar:<name>-linear`).
 * - Switches to Solar Bold (`solar:<name>-bold`) when `active={true}` or `variant="bold"`,
 *   falling back to Linear if a particular icon has no Bold counterpart.
 * - Accepts either a base slug (e.g. "widget-2") or full Iconify name ("solar:widget-2-linear").
 */
export default function SolarIcon({
  name,
  active = false,
  variant,
  size,
  className = "",
  strokeWidth, // accepted for API compatibility; Solar icons use native geometry
  stroke, // accepted for compatibility; inherits currentColor
  "aria-label": ariaLabel,
  "aria-hidden": ariaHidden,
  ...rest
}) {
  if (!name) return null;

  let resolvedName = name;
  if (!name.startsWith("solar:")) {
    const desiredVariant = variant || (active ? "bold" : "linear");
    const candidate = `${name}-${desiredVariant}`;
    const fallback = `${name}-linear`;
    const key = SOLAR_COLLECTION.icons[candidate] ? candidate : fallback;
    resolvedName = `solar:${key}`;
  } else if (active && name.endsWith("-linear")) {
    const boldKey = name.slice("solar:".length).replace(/-linear$/, "-bold");
    if (SOLAR_COLLECTION.icons[boldKey]) {
      resolvedName = `solar:${boldKey}`;
    }
  }

  const hasSizeClass = /\b(?:w-|h-|size-)/.test(className);
  const resolvedSize = size ?? (hasSizeClass ? undefined : 20);

  return (
    <Icon
      icon={resolvedName}
      width={resolvedSize}
      height={resolvedSize}
      className={`inline-block shrink-0 ${className}`.trim()}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? ariaHidden : (ariaHidden ?? true)}
      {...rest}
    />
  );
}
