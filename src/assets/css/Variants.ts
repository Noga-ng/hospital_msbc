
export const modalVariants = {
    hidden: {
        opacity: 0,
        y: 35,
        scale: 0.96,
    },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
            type: "spring" as const,
            stiffness: 220,
            damping: 24,
        },
    },
    exit: {
        opacity: 0,
        y: 25,
        scale: 0.97,
        transition: {
            duration: 0.2,
            ease: "easeInOut" as const,
        },
    },
};

export const overlayVariants = {
    hidden: {
        opacity: 0,
        backdropFilter: "blur(0px)",
    },
    visible: {
        opacity: 1,
        backdropFilter: "blur(8px)",
        transition: { duration: 0.25 },
    },
    exit: {
        opacity: 0,
        backdropFilter: "blur(0px)",
        transition: { duration: 0.2 },
    },
};