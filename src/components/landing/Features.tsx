import React from "react";
import { motion } from "framer-motion";
import { Layers, Paintbrush, Eye, Code2, Zap, RefreshCw } from "lucide-react";

const features = [
  {
    icon: Layers,
    title: "Multi-Page Sites",
    description: "Generate complete websites with multiple pages, navigation, and routing — all from one prompt.",
  },
  {
    icon: Paintbrush,
    title: "React + Tailwind",
    description: "Clean, modern code using React components and Tailwind CSS. Production-ready output.",
  },
  {
    icon: Eye,
    title: "Live Preview",
    description: "See your website render in real-time as the AI generates it. Toggle between device sizes.",
  },
  {
    icon: Code2,
    title: "Full Source Code",
    description: "Browse all generated files with syntax highlighting. Copy individual files or download as ZIP.",
  },
  {
    icon: Zap,
    title: "Streaming Generation",
    description: "Watch the code appear in real-time with streaming AI responses. No waiting for a full result.",
  },
  {
    icon: RefreshCw,
    title: "Iterative Editing",
    description: "Ask the AI to modify specific parts. It only changes what you ask — no full regeneration.",
  },
];

const Features = () => {
  return (
    <section className="py-24">
      <div className="container mx-auto px-6 max-w-6xl">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl sm:text-4xl font-display font-bold mb-4">
            Everything you need
          </h2>
          <p className="text-muted-foreground text-lg">Powerful features for building beautiful websites.</p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              className="group p-6 rounded-2xl bg-card border border-border card-shadow hover:card-shadow-hover transition-all duration-300"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <feature.icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-display font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
