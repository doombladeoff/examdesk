"use client";

import dynamic from "next/dynamic";

export default dynamic(() => import("./pdf-viewer"), { ssr: false });
