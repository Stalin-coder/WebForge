import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const CODE_SNIPPETS = [
  {
    title: "Setting up components...",
    language: "tsx",
    code: `const App = () => {
  return (
    <div className="min-h-screen">
      <Navbar />
      <HeroSection />
      <Features />
      <Footer />
    </div>
  );
};`,
  },
  {
    title: "Styling with Tailwind...",
    language: "css",
    code: `.hero-section {
  @apply relative min-h-screen
    flex items-center justify-center
    bg-gradient-to-br
    from-indigo-600 to-purple-700;
}

.hero-title {
  @apply text-5xl font-bold
    text-white tracking-tight;
}`,
  },
  {
    title: "Building navigation...",
    language: "tsx",
    code: `const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="fixed top-0 w-full
      backdrop-blur-lg bg-white/80 z-50">
      <div className="container mx-auto
        flex justify-between items-center">
        <Logo />
        <MenuItems isOpen={isOpen} />
      </div>
    </nav>
  );
};`,
  },
  {
    title: "Adding interactivity...",
    language: "tsx",
    code: `const ContactForm = () => {
  const [formData, setFormData] = useState({
    name: '', email: '', message: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await sendMessage(formData);
    toast.success('Message sent!');
  };

  return <form onSubmit={handleSubmit}>
    <Input label="Name" />
    <Input label="Email" />
    <Textarea label="Message" />
    <Button type="submit">Send</Button>
  </form>;
};`,
  },
  {
    title: "Creating layouts...",
    language: "tsx",
    code: `const Gallery = ({ images }) => {
  return (
    <div className="grid grid-cols-1
      md:grid-cols-2 lg:grid-cols-3
      gap-6 p-8">
      {images.map((img, i) => (
        <motion.div
          key={i}
          whileHover={{ scale: 1.05 }}
          className="rounded-2xl
            overflow-hidden shadow-xl">
          <img src={img.url}
            alt={img.alt} />
        </motion.div>
      ))}
    </div>
  );
};`,
  },
];

interface CodeCarouselLoaderProps {
  status: string;
}

const CodeCarouselLoader: React.FC<CodeCarouselLoaderProps> = ({ status }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % CODE_SNIPPETS.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const snippet = CODE_SNIPPETS[currentIndex];

  return (
    <div className="flex flex-col items-center justify-center gap-6 p-4 sm:p-8 max-w-lg mx-auto w-full">
      {/* Status */}
      <div className="flex items-center gap-3">
        <div className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-primary" />
        </div>
        <p className="text-foreground font-display font-medium text-sm sm:text-base">{status}</p>
      </div>

      {/* Code window */}
      <div className="w-full rounded-xl border border-border bg-[#1e1e2e] shadow-2xl overflow-hidden">
        {/* Title bar */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-[#181825] border-b border-white/5">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-400/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-400/70" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-400/70" />
          </div>
          <AnimatePresence mode="wait">
            <motion.span
              key={currentIndex}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="text-[11px] text-white/40 font-mono ml-2"
            >
              {snippet.title}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* Code content */}
        <div className="p-4 h-52 sm:h-64 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.pre
              key={currentIndex}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="text-[11px] sm:text-xs font-mono leading-relaxed text-green-300/80 whitespace-pre overflow-hidden"
            >
              {snippet.code}
              <span className="inline-block w-1.5 h-3.5 bg-primary ml-0.5 animate-pulse-glow" />
            </motion.pre>
          </AnimatePresence>

          {/* Gradient fade at bottom */}
          <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-[#1e1e2e] to-transparent" />
        </div>
      </div>

      {/* Dots indicator */}
      <div className="flex gap-1.5">
        {CODE_SNIPPETS.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === currentIndex ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30"
            }`}
          />
        ))}
      </div>

      <p className="text-muted-foreground text-xs sm:text-sm">This may take a moment...</p>
    </div>
  );
};

export default CodeCarouselLoader;
