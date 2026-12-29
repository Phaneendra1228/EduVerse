"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

export default function IntentLink({ onMouseEnter, onFocus, ...props }: ComponentProps<typeof Link>) {
  const [interested, setInterested] = useState(false);
  return <Link
    prefetch={interested ? null : false}
    {...props}
    onMouseEnter={event => { setInterested(true); onMouseEnter?.(event); }}
    onFocus={event => { setInterested(true); onFocus?.(event); }}
  />;
}
