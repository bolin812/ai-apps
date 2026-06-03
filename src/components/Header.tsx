import { Headset, Sparkles, BookOpen } from "lucide-react";

export default function Header() {
  return (
    <header className="py-6 border-b border-[#E6DCD2] bg-white rounded-2xl p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-softpink-light text-wood rounded-xl shadow-xs flex items-center justify-center">
          <Headset className="w-8 h-8 text-[#A78B8D]" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-wood font-sans">
              大学英语听力特训诊断
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-softpink text-[#8A5A5C] border border-[#E8C5C8]/40">
              听力放大镜
            </span>
          </div>
          <p className="text-sm text-[#4A3E3D]/70 mt-1 max-w-xl">
          </p>
        </div>
      </div>
      
    </header>
  );
}
