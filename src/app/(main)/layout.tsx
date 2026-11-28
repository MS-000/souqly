import { Sidebar } from "@/components/layout/sidebar";
import { BottomNav } from "@/components/layout/mobile-nav";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Sidebar />
      <div className="min-h-dvh pb-16 md:pb-0 md:ps-[72px] lg:ps-[248px]">{children}</div>
      <BottomNav />
    </>
  );
}
