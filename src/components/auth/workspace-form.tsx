"use client";

import { useActionState } from "react";
import { createWorkspace } from "@/lib/auth/actions";
import { Field, FormMessage, Submit } from "./fields";

export function CreateWorkspaceForm() {
  const [state, action] = useActionState(createWorkspace, {});
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Workspace name" name="name" hint="Usually your business or studio name. You can change it later." error={state.fieldErrors?.name} />
      <Submit pendingLabel="Creating…">Create workspace</Submit>
    </form>
  );
}
