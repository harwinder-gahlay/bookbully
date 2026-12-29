"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { openPage } from "@/lib/open-page";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="quiet"
      pending={pending}
      className="-ml-3"
      onClick={async () => {
        setPending(true);
        await createClient().auth.signOut({ scope: "local" });
        openPage("/");
      }}
    >
      {!pending && <LogOut aria-hidden className="size-4" />}
      Log out
    </Button>
  );
}
