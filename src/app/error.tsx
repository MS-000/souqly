"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-extrabold tracking-tight">{t("pages.errorTitle")}</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">{t("pages.errorDesc")}</p>
      {error.digest ? <p className="mt-2 text-xs text-subtle">{t("pages.errorRef", { ref: error.digest })}</p> : null}
      <Button className="mt-6" onClick={reset}>
        {t("common.retry")}
      </Button>
    </main>
  );
}
