"use client";
import Image from "next/image";
import { usePathname } from 'next/navigation'
import {motion, AnimatePresence} from "motion/react";
import { memo } from "react";

const HERO_PEN =
  "/homepage/hero-pen.png";

const HeroPen = memo(function HeroPen(){
  const pathname = usePathname();
return(
      <AnimatePresence key={pathname} mode="wait" initial={true} >
        <motion.div 
            initial={{ rotate: -2 }} 
            animate={{ rotate: 2 }} 
            exit={{ rotate: -2 }}
            transition={{ delay: 0.3, duration: 1.5, ease: "easeInOut", type:"spring", stiffness: 400 }}
            className="hidden absolute top-14 -right-6.5 lg:flex flex-1 items-center justify-end max-w-85">
              <Image
                  src={HERO_PEN}
                  alt="Featured pen"
                  width={200}
                  height={188}
                  className="object-contain h-auto"
                  style={{ filter: "drop-shadow(0 12px 32px rgba(0,0,0,0.22))" }}
                  priority
                />  
          </motion.div>
        </AnimatePresence>
)});

export default HeroPen;