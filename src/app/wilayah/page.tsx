import type { Metadata } from "next";
import { RegionsDirectoryClient } from "@/components/regions/RegionsDirectoryClient";

export const metadata: Metadata = { title: "Direktori Wilayah" };

export default function RegionsPage() {
  return <RegionsDirectoryClient />;
}
