"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export function ErrorView({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="py-16">
      <h1 className="text-3xl">We lost our place.</h1>
      <p className="mt-3 max-w-md text-muted">Something went wrong while loading this page. Your reading is safe. Try again in a moment.</p>
      {error.digest && <p className="mt-2 text-sm text-muted">Reference: {error.digest}</p>}
      <Button className="mt-6" onClick={retry}>Try again</Button>
    </div>
  );
}
