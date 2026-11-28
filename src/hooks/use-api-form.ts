"use client";

import { useState } from "react";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ClientApiError, errorMessage } from "@/lib/client-api";

/** Submits a form, maps server-side field errors back onto the inputs and exposes a top-level error. */
export function useFormSubmit<T extends FieldValues>(setError: UseFormSetError<T>) {
  const [formError, setFormError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setFormError(null);
    try {
      await action();
    } catch (error) {
      if (error instanceof ClientApiError && error.fields) {
        let mapped = false;
        for (const [key, message] of Object.entries(error.fields)) {
          if (key && key !== "_") {
            setError(key as Path<T>, { message });
            mapped = true;
          }
        }
        if (!mapped) setFormError(error.message);
      } else {
        setFormError(errorMessage(error));
      }
    }
  }

  return { formError, setFormError, run };
}
