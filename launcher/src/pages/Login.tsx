import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);

    const { state } = useAppContext();
    const navigate = useNavigate();
    const recoverUrl =
        state.meta.launcher?.links.recoverAccount || 'https://github.com/Aronshire';
    const appName = state.meta.launcher?.name || 'MineLaunch';

    useEffect(() => {
        if (!window.electron) return;

        window.electron.receive<string>('loginError', (data) => {
            if (
                (data === 'User not found' ||
                    data === 'Wrong password' ||
                    data === 'Invalid username or password.') &&
                state.language['login:wrong:password']
            ) {
                setError(state.language['login:wrong:password']);
                return;
            }
            setError(data);
        });

        return () => {
            window.electron?.removeListener('loginError');
        };
    }, [state.language]);

    function handleLogin() {
        setError(null);
        if (!username.trim() || !password) {
            setError(state.language['login:wrong:password']);
            return;
        }
        if (window.electron) {
            window.electron.send('login', { username: username.trim(), password });
        } else {
            setError(state.language['login:wrong:restart']);
        }
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Enter') {
            handleLogin();
        }
    }

    return (
        <div
            className="w-full h-screen bg-cover bg-center fixed top-0 left-0 rounded-b-lg z-0 mt-9"
            style={{ backgroundImage: `url('./hero.webp')` }}
        >
            <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px] flex items-center justify-center rounded-xl">
                <div className="relative">
                    <div className="absolute -inset-1 bg-gradient-to-r from-brand/30 via-amber-500/10 to-brand/30 rounded-2xl blur-xl pointer-events-none" />
                    <div className="bg-[#121212]/90 p-10 rounded-2xl shadow-2xl backdrop-blur-md w-[420px] text-center flex flex-col items-center relative border border-stone-800">
                        <div className="flex flex-col items-center w-full">
                            <img
                                className="pointer-events-none mb-3 rounded-2xl shadow-lg"
                                src="./logo.png"
                                width={84}
                                alt={appName}
                            />
                            <span className="font-[Panton] text-2xl tracking-wide">{appName}</span>
                            <span className="text-xs text-stone-400 mt-1">
                                {state.language['login:title'] || 'Giriş Yap'}
                            </span>
                        </div>

                        {error && (
                            <div className="mt-5 bg-red-900/80 border border-red-700 text-xs p-2.5 rounded-lg w-full">
                                {error}
                            </div>
                        )}

                        <div className="flex flex-col gap-3.5 w-full mt-6">
                            <input
                                value={username}
                                onKeyDown={handleKeyDown}
                                onChange={(e) => setUsername(e.target.value)}
                                type="text"
                                placeholder="Kullanıcı Adı (Demo)"
                                className="py-2.5 px-3.5 focus:outline-none focus:ring-1 focus:ring-brand rounded-lg w-full bg-stone-800/90 text-white text-sm"
                            />
                            <input
                                value={password}
                                onKeyDown={handleKeyDown}
                                onChange={(e) => setPassword(e.target.value)}
                                type="password"
                                placeholder="Şifre (demo1234)"
                                className="py-2.5 px-3.5 focus:outline-none focus:ring-1 focus:ring-brand rounded-lg w-full bg-stone-800/90 text-white text-sm"
                            />
                        </div>

                        <button
                            type="button"
                            onClick={handleLogin}
                            className="font-[Panton] mt-6 bg-brand hover:bg-brand/85 text-black font-bold duration-300 rounded-lg w-full py-3 shadow-lg"
                        >
                            {state.language['login:button']}
                        </button>

                        <div className="flex justify-between w-full text-xs mt-6 text-stone-300 z-10">
                            <button
                                type="button"
                                onClick={() => window.electron?.send('open-url', recoverUrl)}
                                className="hover:text-white duration-300"
                            >
                                {state.language['login:forgotpassword']}
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/register')}
                                className="hover:text-brand duration-300 font-medium"
                            >
                                {state.language['login:register']}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
