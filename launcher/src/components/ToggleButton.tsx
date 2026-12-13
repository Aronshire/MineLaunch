import { useAppContext } from '../context/AppContext';

interface ToggleButtonProps {
    isEnabled: boolean;
    onChange: (enabled: boolean) => void;
}

export default function ToggleButton({ isEnabled, onChange }: ToggleButtonProps) {
    const { state } = useAppContext();

    return (
        <div
            className="grid grid-cols-2 items-center justify-between cursor-pointer rounded-lg bg-stone-700/70"
            onClick={() => onChange(!isEnabled)}
        >
            <div
                className={`flex text-nowrap items-center justify-center rounded-l-lg duration-300 h-full w-full px-[15px] py-2.5 text-xs font-medium ${
                    isEnabled ? 'text-gray-300 hover:bg-red-900/15' : 'bg-red-800/15 text-red-500'
                }`}
            >
                {state.language['settings:switch:disable']}
            </div>
            <div
                className={`flex items-center justify-center rounded-r-lg h-full duration-300 w-full py-2.5 text-xs font-medium ${
                    isEnabled ? 'bg-green-900/60 text-green-500' : 'text-gray-300 hover:bg-green-900/15'
                }`}
            >
                {state.language['settings:switch:active']}
            </div>
        </div>
    );
}
