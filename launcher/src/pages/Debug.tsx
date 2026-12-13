import React, { useEffect, useRef, useState } from 'react';

const dragRegionStyle = { WebkitAppRegion: 'drag' } as React.CSSProperties;
const noDragRegionStyle = { WebkitAppRegion: 'no-drag' } as React.CSSProperties;

export default function Debug() {
    const [logs, setLogs] = useState<string[]>([]);
    const logEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!window.electron) return;

        window.electron.receive<string>('log-message', (data) => {
            setLogs((prev) => [...prev, String(data)]);
        });

        return () => {
            window.electron?.removeListener('log-message');
        };
    }, []);

    useEffect(() => {
        logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [logs]);

    return (
        <div className="w-full fixed text-white top-0 left-0 rounded-lg z-0 font-mono h-full flex flex-col bg-[#161616]">
            <div
                className="bg-[#080808] text-green-400 px-4 py-2.5 flex items-center justify-between rounded-t-lg"
                style={dragRegionStyle}
            >
                <span className="text-sm font-semibold">MineLaunch · Debug Console</span>

                <div style={noDragRegionStyle} className="text-xs gap-6 flex items-center">
                    <button
                        type="button"
                        onClick={() => window.electron?.send('send-logs')}
                        className="hover:text-gray-200 duration-200 bg-stone-800 px-3 py-1 rounded"
                    >
                        Send Logs to API
                    </button>
                    <button
                        type="button"
                        onClick={() => window.electron?.send('close-debug-window')}
                    >
                        <i className="fas fa-times hover:text-gray-300 duration-300" />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 text-xs leading-relaxed select-text">
                {logs.map((line, index) => (
                    <pre key={index} className="whitespace-pre-wrap mb-1.5 text-green-200 font-mono">
                        {line}
                    </pre>
                ))}
                <div ref={logEndRef} />
            </div>
        </div>
    );
}
