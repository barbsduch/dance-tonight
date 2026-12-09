import type { Metadata } from "next";
import { SignupFormView } from "@/views/SignupForm";

export const metadata: Metadata = { title: "Sign up as an organiser" };

export default function Page() {
  return <SignupFormView type="organiser" />;
}
