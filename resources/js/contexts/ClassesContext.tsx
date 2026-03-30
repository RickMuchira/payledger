import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface SchoolClass {
    id: number;
    name: string;
    display_name: string;
    student_count?: number;
}

interface ClassesContextValue {
    classes: SchoolClass[];
    displayName: (rawName: string) => string;
    reload: () => void;
}

const ClassesContext = createContext<ClassesContextValue>({
    classes: [],
    displayName: (name) => name,
    reload: () => {},
});

export function ClassesProvider({ children }: { children: React.ReactNode }) {
    const [classes, setClasses] = useState<SchoolClass[]>([]);

    const load = () => {
        api.get<SchoolClass[]>('/api/classes').then(setClasses).catch(console.error);
    };

    useEffect(() => {
        load();
    }, []);

    const displayName = (rawName: string): string => {
        const found = classes.find((c) => c.name === rawName);
        return found?.display_name ?? rawName;
    };

    return <ClassesContext.Provider value={{ classes, displayName, reload: load }}>{children}</ClassesContext.Provider>;
}

export function useClasses(): ClassesContextValue {
    return useContext(ClassesContext);
}
