import { useContext } from "react";

export default function useHook<T>(
    name: string,
    contextType: React.Context<T|null>,
): T {
    const context = useContext(contextType);

    if (!context) {
        throw new Error(`${name} doit être utilisé dans AuthProvider.`);
    }

    return context;
}
