import type { Metadata } from "next";
import { AccountView } from "@/views/Account";

export const metadata: Metadata = { title: "Account" };

export default function Page() {
  return <AccountView />;
}
