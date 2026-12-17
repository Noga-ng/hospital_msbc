import { motion } from "framer-motion";
import { Outlet } from "react-router";
import NavBar from "./components/NavBar/NavBar";

export default function Layout() {
  return (
    <motion.div
      initial={{ opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
      className="min-h-screen w-full"
    >
      <NavBar />
      <Outlet />
    </motion.div>
  );
}
