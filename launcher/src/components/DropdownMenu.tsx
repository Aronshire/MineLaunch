import { useEffect, useRef, useState } from 'react';
import { DropdownOption } from '../types/launcher';

interface DropdownMenuProps<T extends string = string> {
    options: DropdownOption<T>[];
    selectedOption?: DropdownOption<T>;
    onSelect: (option: DropdownOption<T>) => void;
}

export default function DropdownMenu<T extends string = string>({
    options,
    selectedOption,
    onSelect
}: DropdownMenuProps<T>) {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div ref={ref} className="relative inline-block text-start w-[10.5rem] z-10">
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                className="bg-stone-700 flex justify-between items-center px-3 text-white w-full py-2.5 text-xs focus:outline-none rounded-lg"
            >
                <span>{selectedOption?.label || 'Select'}</span>
                <i className={`fa-solid fa-chevron-up duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <div
                className={`absolute right-0 mt-2 w-full bg-stone-700/95 rounded-lg text-xs shadow-lg overflow-hidden transform transition-transform duration-200 ${
                    isOpen ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0 pointer-events-none'
                } origin-top`}
            >
                <ul className="py-1">
                    {options.map((option) => (
                        <li key={option.id}>
                            <button
                                type="button"
                                className={`block w-full text-left px-3 py-2 hover:bg-stone-600/60 ${
                                    selectedOption?.id === option.id ? 'font-bold' : ''
                                }`}
                                onClick={() => {
                                    onSelect(option);
                                    setIsOpen(false);
                                }}
                            >
                                {option.label}
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
