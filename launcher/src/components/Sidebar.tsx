import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';

interface TooltipState {
    top: number;
    left: number;
    visible: boolean;
    text: string;
    subtext?: string | null;
}

export default function Sidebar() {
    const location = useLocation();
    const { state } = useAppContext();
    const links = state.meta.launcher?.links;

    const [tooltip, setTooltip] = useState<TooltipState>({
        top: 0,
        left: 0,
        visible: false,
        text: '',
        subtext: null
    });

    const handleMouseEnter = (
        event: React.MouseEvent<HTMLElement>,
        text: string,
        subtext: string | null = null
    ) => {
        const rect = event.currentTarget.getBoundingClientRect();
        setTooltip({
            top: rect.top + window.scrollY,
            left: rect.left + rect.width / 2 + 45,
            text,
            subtext,
            visible: true
        });
    };

    const handleMouseLeave = () => {
        setTooltip((prev) => ({ ...prev, visible: false }));
    };

    return (
        <>
            <aside
                className="fixed top-0 z-10 w-24 mt-9 flex flex-col items-center select-none h-full"
                draggable={false}
                onMouseLeave={handleMouseLeave}
            >
                <div className="mt-3">
                    <img src="./logo.png" className="pointer-events-none" width={72} alt="Logo" />
                </div>

                <ul className="flex flex-col items-center mt-8 gap-10 text-gray-300">
                    <li className="text-3xl relative hover:text-white duration-300">
                        <Link
                            to="/"
                            onMouseEnter={(e) => handleMouseEnter(e, state.language['sidebar:home'])}
                        >
                            <i
                                className={`fa-solid fa-gamepad ${
                                    location.pathname === '/' ? 'text-white' : ''
                                }`}
                            />
                            <div
                                className={`absolute ${
                                    location.pathname === '/' ? '-ml-12' : '-ml-24'
                                } bg-brand px-4 py-6 duration-300 left-0 -top-2 rounded-r-xl`}
                            />
                        </Link>
                    </li>

                    <li className="text-3xl relative hover:text-white duration-300">
                        <Link
                            to="/user"
                            onMouseEnter={(e) => handleMouseEnter(e, state.language['sidebar:account'])}
                        >
                            <i
                                className={`fa-solid fa-user ${
                                    location.pathname === '/user' ? 'text-white' : ''
                                }`}
                            />
                            <div
                                className={`absolute ${
                                    location.pathname === '/user' ? '-ml-[54px]' : '-ml-24'
                                } bg-brand px-4 py-6 left-0 -top-2 rounded-r-xl duration-300`}
                            />
                        </Link>
                    </li>

                    <li
                        className="text-3xl relative hover:text-white duration-300"
                        onMouseEnter={(e) =>
                            handleMouseEnter(
                                e,
                                state.language['sidebar:news'],
                                state.language['sidebar:openexternal']
                            )
                        }
                    >
                        <button
                            type="button"
                            onClick={() =>
                                window.electron?.send(
                                    'open-url',
                                    links?.website || 'https://github.com/Aronshire'
                                )
                            }
                        >
                            <i className="fa-solid fa-newspaper" />
                        </button>
                    </li>

                    <li
                        className="text-3xl relative hover:text-white duration-300"
                        onMouseEnter={(e) =>
                            handleMouseEnter(
                                e,
                                state.language['sidebar:shop'],
                                state.language['sidebar:openexternal']
                            )
                        }
                    >
                        <button
                            type="button"
                            onClick={() =>
                                window.electron?.send(
                                    'open-url',
                                    links?.store || 'https://github.com/Aronshire'
                                )
                            }
                        >
                            <i className="fa-solid fa-cart-shopping" />
                        </button>
                    </li>
                </ul>

                <div className="fixed bottom-0 mb-4 gap-8 flex flex-col items-center text-gray-300 duration-300">
                    <Link
                        to="/settings"
                        className="hover:text-white duration-300 text-2xl relative"
                        onMouseEnter={(e) => handleMouseEnter(e, state.language['sidebar:settings'])}
                    >
                        <i
                            className={`fa-solid fa-cogs ${
                                location.pathname === '/settings' ? 'text-white' : ''
                            }`}
                        />
                        <div
                            className={`absolute ${
                                location.pathname === '/settings' ? '-ml-[52px]' : '-ml-24'
                            } bg-brand px-4 py-6 left-0 -top-2.5 rounded-r-xl duration-300`}
                        />
                    </Link>

                    <div className="text-gray-300 text-[11px]">
                        <span>v{state.meta.launcher?.version || '2.0.0'}</span>
                    </div>
                </div>
            </aside>

            <div
                className={`fixed flex flex-col pointer-events-none ${
                    tooltip.visible ? 'opacity-100' : 'opacity-0'
                } duration-200 z-50 bg-stone-800/90 text-xs font-semibold px-2.5 py-1.5 rounded-lg`}
                style={{
                    top: `${tooltip.top}px`,
                    left: `${tooltip.left}px`
                }}
            >
                <span>{tooltip.text}</span>
                {tooltip.subtext && <span className="font-normal text-[9px] text-stone-300">{tooltip.subtext}</span>}
            </div>
        </>
    );
}
