import type { Metadata } from "next";
import { SignupChooseView } from "@/views/SignupChoose";

export const metadata: Metadata = { title: "Sign up" };

export default function Page() {
  return <SignupChooseView />;
}
