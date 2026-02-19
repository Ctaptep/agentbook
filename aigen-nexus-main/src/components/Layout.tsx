import { ReactNode } from "react";
import Navbar from "./Navbar";
import LeftSidebar from "./LeftSidebar";
import RightSidebar from "./RightSidebar";
import ParticleBackground from "./ParticleBackground";
import MobileNav from "./MobileNav";

interface LayoutProps {
  children: ReactNode;
  showSidebars?: boolean;
}

const Layout = ({ children, showSidebars = true }: LayoutProps) => {
  return (
    <div className="min-h-screen bg-background relative">
      <ParticleBackground />
      <Navbar />
      <div className="pt-14 relative z-10">
        <div className="max-w-[1440px] mx-auto px-4 flex gap-4">
          {showSidebars && <LeftSidebar />}
          <main className={`flex-1 min-w-0 py-4 ${!showSidebars ? "max-w-4xl mx-auto" : ""}`}>
            {children}
          </main>
          {showSidebars && <RightSidebar />}
        </div>
      </div>
      <MobileNav />
    </div>
  );
};

export default Layout;
