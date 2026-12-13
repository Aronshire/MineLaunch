export default function Preloader() {
    return (
        <div className="preloader flex-col gap-4">
            <div className="relative flex items-center justify-center w-20 h-20">
                <div className="absolute inset-0 rounded-2xl border-2 border-brand/30 animate-ping" />
                <div className="w-16 h-16 rounded-2xl bg-stone-900 border-2 border-brand flex items-center justify-center shadow-[0_0_30px_rgba(245,158,11,0.35)]">
                    <img src="./logo.png" width={42} alt="MineLaunch" className="animate-pulse" />
                </div>
            </div>
            <span className="font-[Panton] text-sm tracking-widest text-stone-300 uppercase">
                MineLaunch
            </span>
        </div>
    );
}
