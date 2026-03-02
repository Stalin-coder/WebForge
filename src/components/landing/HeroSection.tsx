import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Terminal } from "lucide-react";
import { useNavigate } from "react-router-dom";

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-[90vh] flex items-center justify-center mesh-bg overflow-hidden px-4">
      {/* Floating orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-[10%] w-48 sm:w-72 h-48 sm:h-72 rounded-full bg-primary/10 blur-3xl animate-float" />
        <div className="absolute bottom-20 right-[15%] w-64 sm:w-96 h-64 sm:h-96 rounded-full bg-accent/10 blur-3xl animate-float" style={{ animationDelay: "2s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="relative z-10 container mx-auto px-2 sm:px-6 text-center max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-primary/10 text-primary text-xs sm:text-sm font-medium mb-6 sm:mb-8">
            <Sparkles className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
            AI-Powered Website Generation
          </div>
        </motion.div>

        <motion.h1
          className="text-3xl sm:text-5xl lg:text-7xl font-display font-bold tracking-tight mb-4 sm:mb-6"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
        >
          Build websites with{" "}
          <span className="gradient-text">AI magic</span>
        </motion.h1>

        <motion.p
          className="text-sm sm:text-lg lg:text-xl text-muted-foreground max-w-2xl mx-auto mb-6 sm:mb-10"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          Describe your vision in plain English. Get a complete, production-ready
          React website in seconds. Preview it live, then download the code.
        </motion.p>

        <motion.div
          className="flex items-center justify-center gap-3 sm:gap-4 flex-wrap"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <button
            onClick={() => navigate("/builder")}
            className="group inline-flex items-center gap-2 sm:gap-3 gradient-bg text-primary-foreground px-5 sm:px-8 py-3 sm:py-4 rounded-xl font-display font-semibold text-sm sm:text-lg shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
          >
            Start Building
            <ArrowRight className="w-4 sm:w-5 h-4 sm:h-5 group-hover:translate-x-1 transition-transform" />
          </button>
          <button
            onClick={() => navigate("/practice")}
            className="group inline-flex items-center gap-2 sm:gap-3 px-5 sm:px-8 py-3 sm:py-4 rounded-xl font-display font-semibold text-sm sm:text-lg border-2 border-primary/30 text-foreground hover:border-primary/60 hover:bg-primary/5 transition-all duration-300 hover:scale-105"
          >
            <Terminal className="w-4 sm:w-5 h-4 sm:h-5 text-primary" />
            Practice Code
          </button>
        </motion.div>

        {/* Prompt preview */}
        <motion.div
          className="mt-8 sm:mt-16 max-w-2xl mx-auto"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
        >
          <div className="rounded-2xl bg-card border border-border card-shadow p-4 sm:p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex gap-1.5">
                <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-destructive/60" />
                <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-accent/60" />
                <div className="w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full bg-primary/60" />
              </div>
              <span className="text-[10px] sm:text-xs text-muted-foreground font-mono">webforge-prompt</span>
            </div>
            <p className="text-left text-muted-foreground text-xs sm:text-sm leading-relaxed font-mono">
              <span className="text-primary">→</span> Build a modern portfolio website for a photographer with a hero section, gallery grid, about page, and contact form with dark theme...
              <span className="inline-block w-2 h-4 bg-primary/60 ml-1 animate-pulse-glow" />
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
