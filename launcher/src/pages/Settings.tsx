import React, { useEffect, useState } from 'react';
import DropdownMenu from '../components/DropdownMenu';
import Checkbox from '../components/Checkbox';
import ToggleButton from '../components/ToggleButton';
import { useAppContext } from '../context/AppContext';
import { DropdownOption, LanguageCode, LauncherSettings } from '../types/launcher';

export default function Settings() {
    const { state } = useAppContext();
    const links = state.meta.launcher?.links;
    const brandName = state.meta.launcher?.name || 'MineLaunch';

    const totalMemoryMB = Math.round((state.meta.system?.memory || 8 * 1024 * 1024 * 1024) / 1024 / 1024);
    const [allocatedMemoryMB, setAllocatedMemoryMB] = useState<number>(
        state.settings.allocatedMemoryMB || 4096
    );
    const [screenX, setScreenX] = useState<number>(state.settings.screenX || 854);
    const [screenY, setScreenY] = useState<number>(state.settings.screenY || 480);
    const [fullscreen, setFullScreen] = useState<boolean>(Boolean(state.settings.fullscreen));

    const languageOptions: DropdownOption<LanguageCode>[] = [
        { id: 'tr_tr', label: <span>TR · Türkçe</span> },
        { id: 'en_us', label: <span>EN · English</span> }
    ];

    const versionOptions: DropdownOption[] = [
        { id: 'latest', label: state.language['settings:game:version:latest'] || 'Latest' }
    ];

    const [version, setVersion] = useState<DropdownOption>(versionOptions[0]);
    const [language, setLanguage] = useState<DropdownOption<LanguageCode>>(
        languageOptions.find((l) => l.id === state.settings.language) || languageOptions[0]
    );

    const [betaCodeCheck, setBetaCodeCheck] = useState(false);
    const [starter, setStarter] = useState<boolean>(Boolean(state.settings.starter));
    const [discordPresence, setDiscordPresence] = useState<boolean>(
        Boolean(state.settings.discordPresence)
    );
    const [exitDock, setExitDock] = useState<boolean>(Boolean(state.settings.exitDock));
    const [uploadLogs, setUploadLogs] = useState<boolean>(Boolean(state.settings.uploadLogs));
    const [debug, setDebug] = useState<boolean>(Boolean(state.settings.debug));

    const remainingMemoryMB = Math.max(0, totalMemoryMB - allocatedMemoryMB);
    const allocatedPercentage = Math.min(100, Math.max(0, (allocatedMemoryMB / totalMemoryMB) * 100));

    useEffect(() => {
        const nextSettings: LauncherSettings = {
            allocatedMemoryMB,
            screenX,
            screenY,
            fullscreen,
            version: version.id,
            language: language.id,
            starter,
            discordPresence,
            exitDock,
            uploadLogs,
            debug,
            first: state.settings.first
        };

        window.electron?.send('update-settings', JSON.stringify(nextSettings));
    }, [
        allocatedMemoryMB,
        screenX,
        screenY,
        fullscreen,
        version,
        language,
        starter,
        discordPresence,
        exitDock,
        uploadLogs,
        debug,
        state.settings.first
    ]);

    function handleResolutionInput(
        e: React.ChangeEvent<HTMLInputElement>,
        maxVal: number,
        setter: (val: number) => void
    ) {
        const num = Number(e.target.value);
        if (!Number.isNaN(num) && num >= 0 && num <= maxVal) {
            setter(num);
        }
    }

    return (
        <>
            <div className="grid grid-cols-[70%_30%]">
                <div>
                    <span className="font-[Panton] text-xl uppercase">
                        {state.language['settings:title']}
                    </span>
                </div>
                <div className="items-start">
                    <span className="font-[Panton] text-xl">
                        {state.language['settings:resources'] || 'Kaynaklar'}
                    </span>
                </div>
            </div>

            <div className="mt-4 grid grid-cols-[70%_30%] gap-4 pr-4 h-[85%]">
                <div className="w-full h-full overflow-auto pr-3 custom-scroll pb-16">
                    <div className="mt-2">
                        <span className="text-[#BCB8B9] font-bold text-sm">
                            {state.language['settings:game:title']}
                        </span>

                        <div className="flex items-center justify-between mt-3 z-10">
                            <div className="flex flex-col">
                                <span className="font-semibold text-lg">
                                    {state.language['settings:game:version:title']}
                                </span>
                                <span className="text-xs text-stone-400">
                                    {state.language['settings:game:version:description']}
                                </span>
                            </div>

                            <div className="flex flex-col items-end">
                                <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] text-stone-300">
                                        {state.language['settings:game:version:customversion']}
                                    </span>
                                    <Checkbox isChecked={betaCodeCheck} onChange={setBetaCodeCheck} />
                                </div>
                                <div className="mt-2">
                                    <DropdownMenu
                                        options={versionOptions}
                                        selectedOption={version}
                                        onSelect={setVersion}
                                    />
                                </div>
                            </div>
                        </div>

                        {betaCodeCheck && (
                            <div className="w-full flex flex-col mt-6">
                                <span className="font-semibold text-lg">
                                    {state.language['settings:game:customversion:title']}
                                </span>
                                <span className="text-xs text-stone-400">
                                    {state.language['settings:game:customversion:description']}
                                </span>

                                <div className="flex w-full justify-between items-center mt-3 gap-3">
                                    <input
                                        type="text"
                                        className="w-full bg-stone-700 py-2 text-sm focus:outline-none px-4 rounded-lg"
                                    />
                                    <button
                                        type="button"
                                        className="px-6 py-2.5 text-xs bg-stone-700 hover:bg-stone-600 rounded-lg text-nowrap"
                                    >
                                        {state.language['settings:game:customversion:button']}
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="mt-8 flex flex-col">
                            <span className="font-semibold text-lg">
                                {state.language['settings:game:ram:title']}
                            </span>
                            <span className="text-xs text-stone-400">
                                {state.language['settings:game:ram:description']}
                            </span>
                        </div>

                        <div className="w-full flex items-center">
                            <div className="rounded-lg mt-5 flex gap-4 w-full items-center relative">
                                <div className="flex flex-col w-full items-center">
                                    <input
                                        type="range"
                                        min={1024}
                                        max={totalMemoryMB}
                                        step={128}
                                        value={allocatedMemoryMB}
                                        onChange={(e) => setAllocatedMemoryMB(Number(e.target.value))}
                                        style={{
                                            background: `linear-gradient(to right, #FF9500 ${allocatedPercentage}%, #44403c ${allocatedPercentage}%)`
                                        }}
                                        className="w-full h-2.5 bg-stone-700 rounded-lg appearance-none cursor-pointer accent-white"
                                    />
                                    <div className="flex w-full justify-between mt-2 text-xs text-gray-400">
                                        <span>{(allocatedMemoryMB / 1024).toFixed(1)} GB</span>
                                        <span>{(totalMemoryMB / 1024).toFixed(1)} GB</span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setAllocatedMemoryMB(
                                            Math.max(2048, Math.round(totalMemoryMB / 4 / 128) * 128)
                                        )
                                    }
                                    className="text-brand absolute opacity-80 hover:opacity-100 duration-300 -top-6 right-0 text-[11px] flex items-center gap-1"
                                >
                                    <span>⚡</span>
                                    <span>{state.language['settings:game:ram:recommended']}</span>
                                </button>

                                <div className="flex justify-between w-64 items-center bg-stone-700 px-4 py-3 rounded-lg">
                                    <span className="font-semibold text-sm">
                                        {(allocatedMemoryMB / 1024).toFixed(1)} GB
                                    </span>
                                    <span className="text-gray-300 text-xs">
                                        {(remainingMemoryMB / 1024).toFixed(1)} GB{' '}
                                        {state.language['settings:game:ram:space']}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between mt-8">
                            <div className="flex flex-col">
                                <span className="font-semibold text-lg">
                                    {state.language['settings:game:screen:title']}
                                </span>
                                <span className="text-xs text-stone-400">
                                    {state.language['settings:game:screen:description']}
                                </span>

                                <div className="flex items-center gap-2 mt-3">
                                    <span className="text-xs text-stone-300">
                                        {state.language['settings:game:screen:fullscreen']}
                                    </span>
                                    <Checkbox isChecked={fullscreen} onChange={setFullScreen} />
                                </div>
                            </div>

                            <div className="flex items-center space-x-2 rounded-lg">
                                <input
                                    type="number"
                                    value={screenX}
                                    onChange={(e) => handleResolutionInput(e, 3840, setScreenX)}
                                    className="bg-stone-700 appearance-none text-sm w-20 text-white text-center p-2 rounded-lg focus:outline-none no-arrows"
                                />
                                <span className="text-white text-xl">×</span>
                                <input
                                    type="number"
                                    value={screenY}
                                    onChange={(e) => handleResolutionInput(e, 2160, setScreenY)}
                                    className="bg-stone-700 appearance-none w-20 text-sm text-white text-center p-2 rounded-lg focus:outline-none no-arrows"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mt-8">
                        <span className="text-[#BCB8B9] font-bold text-sm">
                            {state.language['settings:general:title']}
                        </span>

                        <div className="flex items-center justify-between mt-3">
                            <div className="flex flex-col">
                                <span className="font-semibold text-lg">
                                    {state.language['settings:general:language:title']}
                                </span>
                                <span className="text-xs text-stone-400">
                                    {state.language['settings:general:language:description']}
                                </span>
                            </div>
                            <DropdownMenu
                                options={languageOptions}
                                selectedOption={language}
                                onSelect={setLanguage}
                            />
                        </div>

                        <div className="flex items-center justify-between mt-7">
                            <div className="flex flex-col">
                                <span className="font-semibold text-lg">
                                    {state.language['settings:general:autostart:title']}
                                </span>
                                <span className="text-xs text-stone-400">
                                    {state.language['settings:general:autostart:description']}
                                </span>
                            </div>
                            <ToggleButton isEnabled={starter} onChange={setStarter} />
                        </div>

                        <div className="flex items-center justify-between mt-7">
                            <div className="flex flex-col">
                                <span className="font-semibold text-lg">
                                    {state.language['settings:general:discord:title']}
                                </span>
                                <span className="text-xs text-stone-400">
                                    {state.language['settings:general:discord:description']}
                                </span>
                            </div>
                            <ToggleButton isEnabled={discordPresence} onChange={setDiscordPresence} />
                        </div>

                        <div className="flex items-center justify-between mt-7">
                            <div className="flex flex-col">
                                <span className="font-semibold text-lg">
                                    {state.language['settings:general:exitdock:title']}
                                </span>
                                <span className="text-xs text-stone-400">
                                    {state.language['settings:general:exitdock:description']}
                                </span>
                            </div>
                            <ToggleButton isEnabled={exitDock} onChange={setExitDock} />
                        </div>

                        <div className="flex items-center justify-between mt-7">
                            <div className="flex flex-col">
                                <span className="font-semibold text-lg">
                                    {state.language['settings:general:uploadlogs:title']}
                                </span>
                                <span className="text-xs text-stone-400">
                                    {state.language['settings:general:uploadlogs:description']}
                                </span>
                            </div>
                            <ToggleButton isEnabled={uploadLogs} onChange={setUploadLogs} />
                        </div>

                        <div className="flex items-center justify-between mt-7">
                            <div className="flex flex-col">
                                <span className="font-semibold text-lg">
                                    {state.language['settings:general:debug:title']}
                                </span>
                                <span className="text-xs text-stone-400">
                                    {state.language['settings:general:debug:description']}
                                </span>
                            </div>
                            <ToggleButton isEnabled={debug} onChange={setDebug} />
                        </div>
                    </div>
                </div>

                <div className="flex flex-col">
                    <div className="mt-3 grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() =>
                                window.electron?.send(
                                    'open-url',
                                    links?.support || 'https://github.com/Aronshire'
                                )
                            }
                            className="rounded-lg bg-stone-700 py-2.5 font-semibold text-xs hover:bg-stone-600 duration-200"
                        >
                            Destek
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                window.electron?.send(
                                    'open-url',
                                    links?.faq || 'https://github.com/Aronshire'
                                )
                            }
                            className="rounded-lg bg-stone-700 py-2.5 font-semibold text-xs hover:bg-stone-600 duration-200"
                        >
                            S.S.S.
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                window.electron?.send(
                                    'open-url',
                                    links?.terms || 'https://github.com/Aronshire'
                                )
                            }
                            className="rounded-lg bg-stone-700 py-2.5 font-semibold text-xs hover:bg-stone-600 duration-200"
                        >
                            Hizmet Şartları
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                window.electron?.send(
                                    'open-url',
                                    links?.website || 'https://github.com/Aronshire'
                                )
                            }
                            className="rounded-lg bg-stone-700 py-2.5 font-semibold text-xs hover:bg-stone-600 duration-200"
                        >
                            GitHub
                        </button>
                    </div>

                    <div className="fixed bottom-5 flex flex-col items-center justify-center w-[28%] text-xs text-stone-400 text-center">
                        <span className="font-semibold text-stone-300">{brandName}</span>
                        <span className="text-[11px] mt-0.5">
                            {state.language['settings:footer:noaffiliate']}
                        </span>
                    </div>
                </div>
            </div>
        </>
    );
}
