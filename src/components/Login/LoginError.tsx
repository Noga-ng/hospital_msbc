import {motion} from "framer-motion";
import { FiShield } from "react-icons/fi";

export default function LoginError({error}:{error:string}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-100 
                      bg-red-50 px-4 py-3 text-sm text-red-700"
        >
            <FiShield className="mt-0.5 shrink-0" size={17} />
            <span>{error}</span>
        </motion.div>
    );
}
