import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import validator from 'validator';
import { useAppContext } from '../context/AppContext';

export default function Register() {
    const [username, setUsername] = useState('');
    const [mail, setMail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordAgain, setPasswordAgain] = useState('');
    const [serviceTerms, setServiceTerms] = useState(false);

    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    const { state } = useAppContext();
    const navigate = useNavigate();
    const termsUrl = state.meta.launcher?.links.terms || 'https://github.com/Aronshire';
    const appName = state.meta.launcher?.name || 'MineLaunch';

    useEffect(() => {
        if (!window.electron) return;

        window.electron.receive('successRegister', () => {
            setError(null);
            setSuccess(true);
        });

        window.electron.receive<string>('registerError', (data) => {
            setError(data);
        });

        return () => {
            window.electron?.removeListener('registerError');
            window.electron?.removeListener('successRegister');
        };
    }, []);

    function handleRegister() {
        setError(null);
        if (username.trim().length < 3 || username.trim().length > 16) {
            setError('Kullanıcı adı 3–16 karakter arasında olmalıdır.');
            return;
        }
        if (!validator.isEmail(mail.trim())) {
            setError('Lütfen geçerli bir e-posta adresi giriniz.');
            return;
        }
        if (password.length < 6) {
            setError('Şifreniz en az 6 karakter olmalıdır.');
            return;
        }
        if (password !== passwordAgain) {
            setError('Girilen şifreler eşleşmiyor.');
            return;
        }
        if (!serviceTerms) {
            setError('Hizmet sözleşmesini kabul etmelisiniz.');
            return;
        }

        if (window.electron) {
            window.electron.send('register', {
                username: username.trim(),
                mail: mail.trim(),
                password,
                passwordAgain
            });
        } else {
            setError(state.language['login:wrong:restart']);
        }
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Enter') {
            handleRegister();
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
                                className="pointer-events-none mb-2 rounded-2xl shadow-lg"
                                src="./logo.png"
                                width={76}
                                alt={appName}
                            />
                            <span className="font-[Panton] text-2xl">{appName} · Kayıt Ol</span>
                        </div>

                        {error && (
                            <div className="mt-4 bg-red-900/80 border border-red-700 text-xs p-2.5 rounded-lg w-full">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="mt-4 bg-green-800/90 text-xs p-2.5 rounded-lg w-full">
                                Kayıt başarılı! Giriş ekranına yönlendiriliyorsunuz...
                            </div>
                        )}

                        <div className="flex flex-col gap-3 w-full mt-5">
                            <input
                                value={username}
                                onKeyDown={handleKeyDown}
                                onChange={(e) => setUsername(e.target.value)}
                                type="text"
                                placeholder="Kullanıcı Adı"
                                className="py-2.5 px-3.5 focus:outline-none focus:ring-1 focus:ring-brand rounded-lg w-full bg-stone-800/90 text-white text-sm"
                            />
                            <input
                                value={mail}
                                onKeyDown={handleKeyDown}
                                onChange={(e) => setMail(e.target.value)}
                                type="email"
                                placeholder="E-Posta Adresi"
                                className="py-2.5 px-3.5 focus:outline-none focus:ring-1 focus:ring-brand rounded-lg w-full bg-stone-800/90 text-white text-sm"
                            />
                            <input
                                value={password}
                                onKeyDown={handleKeyDown}
                                onChange={(e) => setPassword(e.target.value)}
                                type="password"
                                placeholder="Şifre"
                                className="py-2.5 px-3.5 focus:outline-none focus:ring-1 focus:ring-brand rounded-lg w-full bg-stone-800/90 text-white text-sm"
                            />
                            <input
                                value={passwordAgain}
                                onKeyDown={handleKeyDown}
                                onChange={(e) => setPasswordAgain(e.target.value)}
                                type="password"
                                placeholder="Şifre Tekrar"
                                className="py-2.5 px-3.5 focus:outline-none focus:ring-1 focus:ring-brand rounded-lg w-full bg-stone-800/90 text-white text-sm"
                            />
                        </div>

                        <div className="flex items-center gap-2 w-full mt-4 text-left">
                            <input
                                type="checkbox"
                                checked={serviceTerms}
                                onChange={() => setServiceTerms((prev) => !prev)}
                            />
                            <button
                                type="button"
                                onClick={() => window.electron?.send('open-url', termsUrl)}
                                className="text-xs text-gray-300 hover:text-white"
                            >
                                Hizmet Sözleşmesini Kabul Ediyorum
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={handleRegister}
                            className="font-[Panton] mt-5 bg-brand hover:bg-brand/85 text-black font-bold duration-300 rounded-lg w-full py-3 shadow-lg"
                        >
                            Hesap Oluştur
                        </button>

                        <div className="flex justify-end w-full text-xs mt-5 text-stone-300 z-10">
                            <button
                                type="button"
                                onClick={() => navigate('/login')}
                                className="hover:text-brand duration-300 font-medium"
                            >
                                Zaten hesabım var → Giriş Yap
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
