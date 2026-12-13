import { Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { NewsItem } from '../types/launcher';

function resolveNewsImage(item: NewsItem): string {
    if (item.imageUrl) {
        return item.imageUrl.startsWith('/') ? `.${item.imageUrl}` : item.imageUrl;
    }
    return './launch.jpg';
}

export default function Home() {
    const { state } = useAppContext();
    const username = state.user.username || 'Demo';
    const clientLabel = state.meta.launcher?.clientLabel || 'MineLaunch Fabric 1.21';
    const websiteUrl = state.meta.launcher?.links.website || 'https://github.com/Aronshire';

    const sortedNews = [...state.news].sort((a, b) => (b.id || 0) - (a.id || 0));

    return (
        <>
            <div className="w-full bg-gradient-to-r from-brand/70 to-brand p-2 rounded-md flex items-center justify-center text-xs gap-2">
                <i className="fa-solid fa-bullhorn" />
                <span>{state.language['home:announcement']}</span>
            </div>

            <div className="mt-4 grid grid-cols-[70%_30%] gap-4 pr-4">
                <div className="relative border-2 border-stone-800 rounded-xl group overflow-hidden max-h-80">
                    <img
                        src="./launch.jpg"
                        className="object-cover group-hover:scale-105 w-full h-80 rounded-xl transition-transform duration-1000 pointer-events-none will-change-transform"
                        alt="Launch Hero"
                    />

                    <div className="absolute flex inset-0 p-4 h-fit opacity-0 group-hover:opacity-100 duration-700 -mt-4 group-hover:mt-0">
                        <div className="flex items-center h-fit gap-1.5 bg-black/50 px-2.5 py-1 rounded-full">
                            <div className="bg-green-500 p-1.5 rounded-full w-fit h-fit" />
                            <span className="text-xs">
                                <strong>
                                    {Number(state.meta.launcher?.online || 0).toLocaleString()}
                                </strong>{' '}
                                {state.language['home:online']}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            if (!state.progress.state) {
                                window.electron?.send('launch');
                            }
                        }}
                        className={`absolute flex flex-col inset-0 m-auto hover:scale-105 ${
                            state.progress.state
                                ? 'bg-teal-600/90 launchButton2'
                                : 'bg-brand/85 launchButton'
                        } text-white rounded-lg w-80 h-20 items-center justify-center transition-all duration-500`}
                    >
                        {state.progress.state ? (
                            <span
                                className="font-extrabold text-xl font-[Panton] text-fuchsia-50 mt-1"
                                style={{ textShadow: '0 4px 4px rgba(0, 0, 0, 0.30)' }}
                            >
                                {state.progress.text || 'Başlatılıyor'}
                            </span>
                        ) : (
                            <>
                                <span
                                    className="font-extrabold text-xl font-[Panton] text-fuchsia-50 mt-1"
                                    style={{ textShadow: '0 4px 4px rgba(0, 0, 0, 0.30)' }}
                                >
                                    {state.language['home:start']}
                                </span>
                                <span className="text-xs font-bold">{clientLabel}</span>
                            </>
                        )}
                    </button>

                    {state.progress.bar.status && (
                        <div className="absolute flex flex-col inset-0 m-auto items-center justify-center mt-44 pointer-events-none">
                            <div>
                                <div className="rounded-lg bg-[#080808] w-80 h-6 overflow-hidden border border-stone-700">
                                    <div
                                        className="h-full bg-gradient-to-r from-green-600/80 to-green-400 rounded-lg duration-300"
                                        style={{
                                            width: `${Number(state.progress.bar.percent || 0)}%`
                                        }}
                                    />
                                </div>
                                <div className="flex justify-between items-start font-bold text-xs mt-1 drop-shadow">
                                    <span>{state.progress.bar.type}</span>
                                    <span>%{state.progress.bar.percent}</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex flex-col relative">
                    <div className="absolute right-24 top-10 bg-brand rounded-full w-32 h-32 transform blur-[50px] z-[0]" />

                    <div className="bg-[#080808] px-10 border-2 border-stone-800 rounded-2xl p-4 mt-24 h-full flex flex-col items-center z-[1]">
                        <div className="flex flex-col items-center">
                            <div className="absolute z-[2] -mt-[114px]">
                                <img
                                    src={`https://mc-heads.net/body/${encodeURIComponent(username)}`}
                                    width={105}
                                    className="custom-crop mt-[1.6px] md:w-32 w-16 md:h-[252px] z-[2] pointer-events-none"
                                    alt={username}
                                />
                            </div>
                            <div className="border-b-[10px] border-brand max-w-48 w-48 rounded-xl mt-[60px] user z-[3]" />
                        </div>

                        <span className="font-bold text-xl mt-3">{username}</span>

                        <Link to="/user" className="w-full">
                            <div className="mt-3 py-2 font-semibold w-full bg-brand hover:bg-brand/80 duration-300 rounded-lg justify-center flex text-sm">
                                {state.language['home:account']}
                            </div>
                        </Link>

                        <button
                            type="button"
                            onClick={() => window.electron?.send('logout')}
                            className="text-stone-400 hover:text-white text-xs mt-3 duration-200"
                        >
                            {state.language['home:logout']}
                        </button>
                    </div>
                </div>
            </div>

            <div className="mt-4 grid grid-cols-[70%_30%]">
                <div className="flex justify-between items-end relative w-full pr-4">
                    <span className="font-[Panton] text-xl">{state.language['home:lastnews']}</span>
                    <button
                        type="button"
                        onClick={() => window.electron?.send('open-url', websiteUrl)}
                        className="text-[10px] hover:text-stone-400 duration-300 text-stone-300 text-start font-normal"
                    >
                        {state.language['home:lastnews:button']}
                    </button>
                </div>

                <div className="flex justify-between items-end relative w-full pr-4">
                    <span className="font-[Panton] text-xl">{state.language['home:friends']}</span>
                </div>
            </div>

            <div className="mt-3 grid grid-cols-[70%_30%] gap-4 pr-4 h-[35%]">
                <div className="flex flex-col items-start overflow-y-auto custom-scroll h-full">
                    <div className="grid lg:grid-cols-2 gap-4 w-full">
                        {sortedNews.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() =>
                                    window.electron?.send('open-url', item.url || websiteUrl)
                                }
                                className="relative group overflow-hidden rounded-xl h-[175px] text-left border-2 border-stone-800 hover:border-brand/60 duration-300"
                            >
                                <img
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    src={resolveNewsImage(item)}
                                    alt={item.title || item.slug}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4 flex flex-col justify-end">
                                    {item.title && (
                                        <span className="font-bold text-sm text-white">
                                            {item.title}
                                        </span>
                                    )}
                                    {item.summary && (
                                        <span className="text-xs text-stone-300 line-clamp-2 mt-1">
                                            {item.summary}
                                        </span>
                                    )}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="relative border-2 border-stone-800 bg-[#0c0c0c] rounded-xl p-4 flex flex-col items-center justify-center text-center">
                    <i className="fa-solid fa-user-group text-2xl text-brand mb-2" />
                    <span className="text-xs text-stone-300">
                        {state.language['home:friends:soon']}
                    </span>
                    <span className="bg-stone-800 text-stone-300 mt-3 px-5 py-1.5 rounded-lg text-xs font-semibold">
                        {state.language['home:friends:soon:button']}
                    </span>
                </div>
            </div>
        </>
    );
}
