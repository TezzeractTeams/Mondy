"use client";

import { useLinkStatus } from "next/link";
import Spinner from "./Spinner";

/** Inside a preset link: spins while that range is on its way. */
export function LinkSpinner() {
  return useLinkStatus().pending ? <Spinner size={12} className="ml-1.5" /> : null;
}
