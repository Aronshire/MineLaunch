import React, { createContext, useContext, useEffect, useReducer } from 'react';
import trLocale from '../../locales/tr_tr.json';
import {
    AppState,
    LauncherMeta,
    LauncherSettings,
    NewsItem,
    ProgressBarState,
    ProgressState,
    UserProfile
} from '../types/launcher';

const initialState: AppState = {
    user: {},
    settings: {
        allocatedMemoryMB: 4096,
        screenX: 854,
        screenY: 480,
        fullscreen: false,
        version: 'latest',
        language: 'tr_tr',
        starter: true,
        discordPresence: true,
        exitDock: true,
        uploadLogs: false,
        debug: false,
        first: true
    },
    news: [],
    meta: {},
    language: trLocale,
    progress: {
        state: false,
        text: '',
        bar: {
            status: false,
            type: '',
            percent: 0
        }
    },
    ready: false
};

type AppAction =
    | { type: 'SET_PROFILE'; payload: UserProfile }
    | { type: 'SET_SETTINGS'; payload: LauncherSettings }
    | { type: 'SET_NEWS'; payload: NewsItem[] }
    | { type: 'SET_LANGUAGE'; payload: Record<string, string> }
    | { type: 'SET_READY'; payload: boolean }
    | { type: 'SET_META'; payload: LauncherMeta }
    | { type: 'SET_PROGRESS'; payload: ProgressState }
    | { type: 'EDIT_PROGRESS'; payload: string }
    | { type: 'EDIT_PROGRESSBAR'; payload: ProgressBarState };

function appReducer(state: AppState, action: AppAction): AppState {
    switch (action.type) {
        case 'SET_PROFILE':
            return { ...state, user: action.payload };
        case 'SET_SETTINGS':
            return { ...state, settings: action.payload };
        case 'SET_NEWS':
            return { ...state, news: action.payload };
        case 'SET_LANGUAGE':
            return { ...state, language: action.payload };
        case 'SET_READY':
            return { ...state, ready: action.payload };
        case 'SET_META':
            return { ...state, meta: action.payload };
        case 'SET_PROGRESS':
            return {
                ...state,
                progress: {
                    state: action.payload.state,
                    text: action.payload.text || '',
                    bar: action.payload.bar || state.progress.bar
                }
            };
        case 'EDIT_PROGRESS':
            return { ...state, progress: { ...state.progress, text: action.payload } };
        case 'EDIT_PROGRESSBAR':
            return { ...state, progress: { ...state.progress, bar: action.payload } };
        default:
            return state;
    }
}

interface AppContextValue {
    state: AppState;
    dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [state, dispatch] = useReducer(appReducer, initialState);

    useEffect(() => {
        if (!window.electron) {
            // Browser preview fallback when running Vite directly without Electron
            dispatch({ type: 'SET_READY', payload: true });
            return;
        }

        window.electron.receive<{ type: AppAction['type']; payload: unknown }>('fromMain', (msg) => {
            if (!msg || typeof msg.type !== 'string') return;
            dispatch(msg as AppAction);
        });

        window.electron.receive<string>('progress', (text) => {
            dispatch({ type: 'EDIT_PROGRESS', payload: text });
        });

        window.electron.receive<ProgressBarState>('progress-bar', (bar) => {
            dispatch({ type: 'EDIT_PROGRESSBAR', payload: bar });
        });

        return () => {
            window.electron?.removeListener('fromMain');
            window.electron?.removeListener('progress');
            window.electron?.removeListener('progress-bar');
        };
    }, []);

    return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
};

export function useAppContext(): AppContextValue {
    const ctx = useContext(AppContext);
    if (!ctx) {
        throw new Error('useAppContext must be used inside an AppProvider');
    }
    return ctx;
}
