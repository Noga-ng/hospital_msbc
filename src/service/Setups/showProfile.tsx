
import { AnimatePresence, motion } from "framer-motion";
import {
    type Dispatch,
    type ReactElement,
    type SetStateAction,
} from "react";

import PhotoLink from "./photoSetup";
import type { PersonnalKind } from "../Type";

interface ProfileVisibilityInterface {
    photo?: string;
    type:PersonnalKind;
    setting: Dispatch<SetStateAction<boolean>>;
    visible: boolean;
}

const backdropVariants = {
    hidden: {
        opacity: 0,
        backdropFilter: "blur(0px)",
    },
    visible: {
        opacity: 1,
        backdropFilter: "blur(15px)",
        transition: {
            duration: 0.3,
        },
    },
    exit: {
        opacity: 0,
        backdropFilter: "blur(0px)",
        transition: {
            duration: 0.25,
        },
    },
};

const imageVariants = {
    hidden: {
        opacity: 0,
        scale: 0.75,
        y: 30,
        rotate: -3,
    },
    visible: {
        opacity: 1,
        scale: 1,
        y: 0,
        rotate: 0,
        transition: {
            type: "spring" as const,
            stiffness: 260,
            damping: 22,
            mass: 0.8,
        },
    },
    exit: {
        opacity: 0,
        scale: 0.85,
        y: 20,
        rotate: 2,
        transition: {
            duration: 0.2,
            ease: "easeInOut" as const,
        },
    },
};

export default function MyProfile({
    photo,
    type,
    setting,
    visible,
}: ProfileVisibilityInterface): ReactElement {

    const hide = (): void => {
        setting(false);
    };

    return (
        <AnimatePresence>
            {visible && (
                <motion.div
                    key="profile-preview"
                    variants={backdropVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    onClick={hide}
                    className="fixed inset-0 z-99999 flex items-center justify-center
                        bg-black/50 backdrop-blur-[15px] p-4 w-screen h-screen"
                >
                    <motion.div
                        variants={imageVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        onClick={(event) => event.stopPropagation()}
                        className="relative block h-[90%] w-fit max-w-full
                            overflow-hidden rounded-3xl"
                    >
                        <img
                            src={photo ? PhotoLink(type, photo) : ""}
                            alt="Photo de profil"
                            className="rounded-3xl object-contain"
                            draggable={false}
                        />
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
