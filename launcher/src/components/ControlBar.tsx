import React from 'react';
import { useAppContext } from '../context/AppContext';

const dragRegionStyle = { WebkitAppRegion: 'drag' } as React.CSSProperties;
const noDragRegionStyle = { WebkitAppRegion: 'no-drag' } as React.CSSProperties;

export default function ControlBar() {
    const { state } = useAppContext();
    const appTitle = state.meta.launcher?.name || 'MineLaunch';
    const links = state.meta.launcher?.links;

    return (
        <div
            className="flex justify-between items-center w-full bg-[#080808] px-7 py-2 text-[10px] z-50 top-0"
            style={dragRegionStyle}
        >
            <div className="flex items-center text-center gap-4">
                <div className="flex gap-2 items-center">
                    <img src="./logo.png" width={20} alt={appTitle} />
                    <span className="font-semibold tracking-wide">{appTitle}</span>
                </div>

                <div className="flex items-center gap-1">
                    <div className="bg-green-500 p-1 rounded-full" />
                    <span className="font-bold">
                        {Number(state.meta.launcher?.online || 0).toLocaleString()}
                    </span>
                    <span>Online</span>
                </div>
            </div>

            <div className="flex items-center gap-4 text-sm" style={noDragRegionStyle}>
                <div className="pr-4 flex items-center text-xs gap-2.5">
                    <button
                        type="button"
                        onClick={() =>
                            window.electron?.send('open-url', links?.discord || 'https://discord.com')
                        }
                        className="hover:text-stone-300 duration-300"
                        title="Discord"
                    >
                        <i className="fa-brands fa-discord" />
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            window.electron?.send(
                                'open-url',
                                links?.website || 'https://github.com/Aronshire'
                            )
                        }
                        className="hover:text-stone-300 duration-300"
                        title="GitHub"
                    >
                        <i className="fa-brands fa-github" />
                    </button>
                </div>

                <button
                    type="button"
                    onClick={() => window.electron?.send('minimizeApp')}
                    className="hover:text-gray-300 duration-300"
                >
                    <i className="fas fa-minus" />
                </button>
                <button
                    type="button"
                    onClick={() => window.electron?.send('closeApp')}
                    className="hover:text-gray-300 duration-300"
                >
                    <i className="fas fa-times hover:rotate-90 duration-300" />
                </button>
            </div>
        </div>
    );
}
