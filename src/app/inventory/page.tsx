import type { Metadata } from "next";

import InventoryEditor from "@/components/InventoryEditor";

export const metadata: Metadata = {
  title: "Inventory | Product Image & Inventory Check",
};

export default function InventoryPage() {
  return <InventoryEditor />;
}
