import { AppShell } from "@/components/shell/app-shell";
import { getCurrentUser, getWorkspace, listBrands } from "@/lib/data/repository";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell brands={listBrands()} user={getCurrentUser()} workspace={getWorkspace()}>
      {children}
    </AppShell>
  );
}
