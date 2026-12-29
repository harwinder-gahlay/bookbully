import Image from "next/image";
import { Notice } from "@/components/ui/feedback";
import { Logo } from "@/components/ui/logo";
import { isSupabaseConfigured } from "@/lib/env";
import reader from "@/public/images/reading-in-sunlight.jpg";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <main id="main" className="flex flex-col px-5 py-6 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          {!isSupabaseConfigured && <Notice tone="error" className="mb-6">Accounts are not connected yet. Add the Supabase settings described in the README.</Notice>}
          {children}
        </div>
      </main>
      <div className="relative hidden lg:block">
        <Image src={reader} alt="" fill placeholder="blur" sizes="45vw" className="object-cover" />
      </div>
    </div>
  );
}
