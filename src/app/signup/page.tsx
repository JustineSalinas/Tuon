import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";
import { AuthAside } from "@/components/auth/auth-aside";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    // Locked to light + terracotta — see login/page.tsx for why.
    <main className="force-light bg-background text-foreground grid min-h-dvh lg:grid-cols-2">
      <AuthAside />
      <div className="flex items-center justify-center px-6 py-12">
        <AuthForm mode="signup" />
      </div>
    </main>
  );
}
