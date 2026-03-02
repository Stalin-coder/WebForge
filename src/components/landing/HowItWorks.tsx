import React from "react";
import { motion } from "framer-motion";
import { MessageSquare, Wand2, Download } from "lucide-react";

const steps = [
  {
    icon: MessageSquare,
    title: "Describe",
    description: "Tell us what you want in plain English. Multi-page sites, specific styles, any feature.",
  },
  {
    icon: Wand2,
    title: "Generate",
    description: "Our AI builds your complete React + Tailwind website in real-time with live streaming.",
  },
  {
    icon: Download,
    title: "Download",
    description: "Preview your site live, tweak with follow-up prompts, then download the full source code.",
  },
];

const HowItWorks = () => {
  return (
    <section className="py-24 bg-secondary/30">
      <div className="container mx-auto px-6 max-w-5xl">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl sm:text-4xl font-display font-bold mb-4">
            Three steps to your website
          </h2>
          <p className="text-muted-foreground text-lg">No coding needed. No design skills required.</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step, i) => (
            <motion.div
              key={step.title}
              className="relative text-center"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
            >
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-bg text-primary-foreground mb-6">
                <step.icon className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-display font-semibold mb-3">{step.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{step.description}</p>
              {i < steps.length - 1 && (
                <div className="hidden md:block absolute top-8 -right-4 w-8 text-border">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
