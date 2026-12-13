import { useAppContext } from '../context/AppContext';

function formatDate(iso?: string | null): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString();
}

export default function User() {
    const { state } = useAppContext();
    const username = state.user.username || 'Demo';

    const details = [
        {
            icon: 'fa-solid fa-envelope',
            label: state.language['user:email'] || 'Email',
            value: state.user.email || '—'
        },
        {
            icon: 'fa-solid fa-calendar-plus',
            label: state.language['user:created'] || 'Created',
            value: formatDate(state.user.createdAt)
        },
        {
            icon: 'fa-solid fa-clock-rotate-left',
            label: state.language['user:lastlogin'] || 'Last Sign-In',
            value: formatDate(state.user.lastLogin)
        },
        {
            icon: 'fa-solid fa-coins',
            label: state.language['user:credit'] || 'Credits',
            value: Number(state.user.credit || 0).toLocaleString()
        },
        {
            icon: 'fa-solid fa-network-wired',
            label: state.language['user:ip'] || 'IP',
            value: state.user.ip || '127.0.0.1'
        }
    ];

    return (
        <div className="pr-4">
            <span className="font-[Panton] text-xl uppercase">
                {state.language['user:title'] || 'Hesap Bilgileri'}
            </span>

            <div className="mt-5 grid grid-cols-[280px_1fr] gap-6">
                <div className="bg-[#0c0c0c] border-2 border-stone-800 rounded-2xl p-6 flex flex-col items-center justify-between">
                    <div className="flex flex-col items-center">
                        <img
                            src={`https://mc-heads.net/body/${encodeURIComponent(username)}`}
                            width={110}
                            className="pointer-events-none drop-shadow-lg"
                            alt={username}
                        />
                        <span className="font-bold text-2xl mt-4">{username}</span>
                        <span className="text-xs text-green-400 mt-1 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
                            AuthMe Doğrulandı
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={() => window.electron?.send('logout')}
                        className="mt-6 w-full py-2.5 rounded-lg bg-red-900/50 hover:bg-red-800/80 border border-red-700/60 text-xs font-semibold duration-200"
                    >
                        {state.language['user:logout'] || 'Oturumu Kapat'}
                    </button>
                </div>

                <div className="bg-[#0c0c0c] border-2 border-stone-800 rounded-2xl p-6 flex flex-col justify-center gap-4">
                    {details.map((item) => (
                        <div
                            key={item.label}
                            className="flex items-center justify-between bg-stone-900/70 border border-stone-800 rounded-xl px-5 py-3.5"
                        >
                            <div className="flex items-center gap-3 text-stone-300 text-sm">
                                <i className={`${item.icon} text-brand w-5 text-center`} />
                                <span>{item.label}</span>
                            </div>
                            <span className="font-semibold text-sm text-white">{item.value}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
