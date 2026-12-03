"use client";

import { useActionState } from "react";
import { renameWorkspace, updateProfile } from "@/lib/auth/actions";
import { Field, FormMessage, Submit } from "@/components/auth/fields";

export function ProfileForm({ fullName, language, email }: { fullName: string; language: "en" | "es"; email: string }) {
  const [state, action] = useActionState(updateProfile, {});
  return (
    <form action={action} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <Field label="Full name" name="fullName" defaultValue={fullName} autoComplete="name" error={state.fieldErrors?.fullName} />
      <div>
        <label htmlFor="f-email" className="mb-1.5 block text-sm font-medium text-navy">Email</label>
        <input id="f-email" value={email} readOnly disabled className="h-11 w-full rounded-[var(--radius-md)] bg-sand-soft px-3.5 text-[15px] text-ink-muted ring-1 ring-line" />
      </div>
      <div>
        <label htmlFor="f-language" className="mb-1.5 block text-sm font-medium text-navy">Language</label>
        <select id="f-language" name="language" defaultValue={language} className="h-11 w-full rounded-[var(--radius-md)] bg-paper px-3 text-[15px] text-navy ring-1 ring-line-strong focus:outline-none focus:ring-2 focus:ring-navy">
          <option value="en">English</option>
          <option value="es">Español</option>
        </select>
        <p className="mt-1.5 text-[13px] text-ink-muted">Your choice is saved. Translated screens are rolling out — the interface is English for now.</p>
      </div>
      <div className="max-w-[200px]"><Submit pendingLabel="Saving…">Save profile</Submit></div>
    </form>
  );
}

export function WorkspaceForm({ id, name, canEdit }: { id: string; name: string; canEdit: boolean }) {
  const [state, action] = useActionState(renameWorkspace, {});
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="workspaceId" value={id} />
      <FormMessage state={state} />
      {canEdit ? (
        <>
          <Field label="Workspace name" name="name" defaultValue={name} error={state.fieldErrors?.name} />
          <div className="max-w-[200px]"><Submit pendingLabel="Saving…">Rename</Submit></div>
        </>
      ) : (
        <>
          <p className="text-sm font-medium text-navy">{name}</p>
          <p className="text-[13px] text-ink-muted">Only owners and admins can rename the workspace.</p>
        </>
      )}
    </form>
  );
}
