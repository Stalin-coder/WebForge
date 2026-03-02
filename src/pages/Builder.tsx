import React, { useState, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Sparkles,
  Monitor,
  Tablet,
  Smartphone,
  Code2,
  Eye,
  Download,
  Copy,
  Check,
  Loader2,
  ArrowLeft,
  X,
} from "lucide-react";
import { Light as SyntaxHighlighter } from "react-syntax-highlighter";
import tsx from "react-syntax-highlighter/dist/esm/languages/hljs/typescript";
import atomOneDark from "react-syntax-highlighter/dist/esm/styles/hljs/atom-one-dark";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { Link } from "react-router-dom";
import CodeCarouselLoader from "@/components/CodeCarouselLoader";

SyntaxHighlighter.registerLanguage("tsx", tsx);

interface GeneratedFile {
  path: string;
  content: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

const DEVICE_SIZES = {
  desktop: { width: "100%", label: "Desktop", icon: Monitor },
  tablet: { width: "768px", label: "Tablet", icon: Tablet },
  mobile: { width: "375px", label: "Mobile", icon: Smartphone },
} as const;

type DeviceSize = keyof typeof DEVICE_SIZES;

const Builder = () => {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [files, setFiles] = useState<GeneratedFile[]>([]);
  const [activeFile, setActiveFile] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const [activeView, setActiveView] = useState<"preview" | "code">("preview");
  const [device, setDevice] = useState<DeviceSize>("desktop");
  const [copied, setCopied] = useState(false);
  const [generationStatus, setGenerationStatus] = useState("");
  const [chatHistory, setChatHistory] = useState<{ role: string; text: string }[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const streamedTextRef = useRef("");
  const throttleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const parseFiles = useCallback((text: string): GeneratedFile[] => {
    try {
      let cleaned = text
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/g, "")
        .trim();

      const startIdx = cleaned.indexOf("{");
      if (startIdx === -1) return [];

      let depth = 0;
      let endIdx = -1;
      for (let i = startIdx; i < cleaned.length; i++) {
        if (cleaned[i] === "{") depth++;
        else if (cleaned[i] === "}") {
          depth--;
          if (depth === 0) { endIdx = i; break; }
        }
      }
      if (endIdx === -1) {
        cleaned = cleaned.substring(startIdx);
        cleaned = cleaned.replace(/,\s*\{[^}]*$/, "");
        const openBrackets = (cleaned.match(/\[/g) || []).length - (cleaned.match(/\]/g) || []).length;
        const openBraces = (cleaned.match(/\{/g) || []).length - (cleaned.match(/\}/g) || []).length;
        cleaned += "]".repeat(Math.max(0, openBrackets)) + "}".repeat(Math.max(0, openBraces));
      } else {
        cleaned = cleaned.substring(startIdx, endIdx + 1);
      }

      cleaned = cleaned
        .replace(/,\s*}/g, "}")
        .replace(/,\s*]/g, "]");

      // Fix bad escape characters that Gemini sometimes produces
      cleaned = cleaned.replace(/\\(?!["\\/bfnrtu])/g, "\\\\");

      const parsed = JSON.parse(cleaned);
      if (parsed.files && Array.isArray(parsed.files)) {
        return parsed.files.filter(
          (f: any) => f.path && typeof f.content === "string"
        );
      }
    } catch (e) {
      console.error("Parse error:", e);
    }
    return [];
  }, []);

  const handleGenerate = async () => {
    if (!prompt.trim() || isGenerating) return;

    const userMessage = prompt.trim();
    setPrompt("");
    setIsGenerating(true);
    setStreamedText("");
    setGenerationStatus("Connecting to AI...");

    const newChatHistory = [
      ...chatHistory,
      { role: "user", text: userMessage },
    ];
    setChatHistory(newChatHistory);

    const apiMessages: Message[] = newChatHistory.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.text,
    }));

    try {
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-website`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            messages: apiMessages,
            existingFiles: files.length > 0 ? files : undefined,
          }),
        }
      );

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Generation failed" }));
        throw new Error(err.error || "Generation failed");
      }

      if (!resp.body) throw new Error("No response stream");

      setGenerationStatus("Generating website...");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content
              || parsed.candidates?.[0]?.content?.parts?.[0]?.text;
            if (content) {
              fullText += content;
              streamedTextRef.current = fullText;
              if (!throttleTimerRef.current) {
                throttleTimerRef.current = setTimeout(() => {
                  setStreamedText(streamedTextRef.current);
                  throttleTimerRef.current = null;
                }, 200);
              }
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      if (textBuffer.trim()) {
        for (let raw of textBuffer.split("\n")) {
          if (!raw) continue;
          if (raw.endsWith("\r")) raw = raw.slice(0, -1);
          if (raw.startsWith(":") || raw.trim() === "") continue;
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content
              || parsed.candidates?.[0]?.content?.parts?.[0]?.text;
            if (content) {
              fullText += content;
            }
          } catch {}
        }
      }

      if (throttleTimerRef.current) {
        clearTimeout(throttleTimerRef.current);
        throttleTimerRef.current = null;
      }
      setStreamedText(fullText);

      const newFiles = parseFiles(fullText);
      if (newFiles.length > 0) {
        if (files.length > 0) {
          const merged = [...files];
          for (const nf of newFiles) {
            const idx = merged.findIndex((f) => f.path === nf.path);
            if (idx >= 0) {
              merged[idx] = nf;
            } else {
              merged.push(nf);
            }
          }
          setFiles(merged);
        } else {
          setFiles(newFiles);
        }
        setActiveFile(0);
        setGenerationStatus("Website generated!");
        setChatHistory([
          ...newChatHistory,
          { role: "assistant", text: fullText },
        ]);
      } else {
        setGenerationStatus("Could not parse files. Please try again.");
      }
    } catch (e: any) {
      setGenerationStatus(`Error: ${e.message}`);
    } finally {
      setIsGenerating(false);
      setTimeout(() => setGenerationStatus(""), 3000);
    }
  };

  const stripImportsExports = (code: string): string => {
    return code
      .split("\n")
      .map((line) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("import ")) return "";
        if (trimmed.startsWith("export default function "))
          return line.replace("export default function ", "function ");
        if (trimmed.startsWith("export default class "))
          return line.replace("export default class ", "class ");
        if (trimmed.startsWith("export default ")) return "";
        if (trimmed.startsWith("export const "))
          return line.replace("export const ", "const ");
        if (trimmed.startsWith("export function "))
          return line.replace("export function ", "function ");
        if (trimmed.startsWith("export {")) return "";
        return line;
      })
      .join("\n");
  };

  const previewHtml = useMemo(() => {
    if (files.length === 0) return "";

    const sorted = [...files].sort((a, b) => {
      const aIsApp = a.path.toLowerCase().includes("app.");
      const bIsApp = b.path.toLowerCase().includes("app.");
      if (aIsApp && !bIsApp) return 1;
      if (!aIsApp && bIsApp) return -1;
      return 0;
    });

    const allCode = sorted
      .map((f) => {
        const cleaned = stripImportsExports(f.content);
        return `// === ${f.path} ===\n${cleaned}`;
      })
      .join("\n\n");

    const safeCode = allCode.replace(/<\/script>/gi, "<\\/script>");

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://cdn.tailwindcss.com"><\/script>
  <script src="https://unpkg.com/react@18/umd/react.production.min.js"><\/script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"><\/script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"><\/script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: system-ui, -apple-system, sans-serif; }
    img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="text/babel" data-type="module">
    const { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext, Fragment } = React;

    window.onerror = function(msg, url, line, col, error) {
      console.error('Runtime error:', msg);
      var root = document.getElementById('root');
      if (root && (!root.innerHTML || root.innerHTML.trim() === '')) {
        root.innerHTML = '<div style="padding:2rem;color:#ef4444;font-family:monospace"><h2>Runtime Error</h2><pre style="white-space:pre-wrap;background:#1e1e1e;color:#f8f8f2;padding:1rem;border-radius:8px;margin-top:1rem">' + msg + '</pre></div>';
      }
      return true;
    };

    window.addEventListener('click', function(e) {
      var link = e.target.closest && e.target.closest('a');
      if (link) {
        var href = link.getAttribute('href');
        if (href && (href.startsWith('/') || href.startsWith('#') || href === '')) {
          e.preventDefault();
          if (href.startsWith('#')) {
            var el = document.querySelector(href);
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }
        }
      }
    }, true);

    try {
      ${safeCode}

      const rootEl = document.getElementById('root');
      const root = ReactDOM.createRoot(rootEl);
      
      class ErrorBoundary extends React.Component {
        constructor(props) { super(props); this.state = { hasError: false, error: null }; }
        static getDerivedStateFromError(error) { return { hasError: true, error }; }
        render() {
          if (this.state.hasError) {
            return React.createElement('div', {style:{padding:'2rem',color:'#ef4444',fontFamily:'monospace'}},
              React.createElement('h2', null, 'Component Error'),
              React.createElement('pre', {style:{whiteSpace:'pre-wrap',background:'#1e1e1e',color:'#f8f8f2',padding:'1rem',borderRadius:'8px',marginTop:'1rem'}}, this.state.error?.message || 'Unknown error'),
              React.createElement('button', {onClick: () => this.setState({hasError:false,error:null}), style:{marginTop:'1rem',padding:'0.5rem 1rem',background:'#3b82f6',color:'white',border:'none',borderRadius:'6px',cursor:'pointer'}}, 'Try Again')
            );
          }
          return this.props.children;
        }
      }

      root.render(React.createElement(ErrorBoundary, null, React.createElement(typeof App !== 'undefined' ? App : () => React.createElement('div', {style:{padding:'2rem',textAlign:'center'}}, 'No App component found'))));
    } catch (err) {
      document.getElementById('root').innerHTML = '<div style="padding:2rem;color:#ef4444;font-family:monospace"><h2 style="margin-bottom:1rem">Preview Error</h2><pre style="white-space:pre-wrap;background:#1e1e1e;color:#f8f8f2;padding:1rem;border-radius:8px;overflow:auto">' + err.message + '</pre></div>';
    }
  <\/script>
</body>
</html>`;
  }, [files]);

  const handleCopy = async () => {
    if (files.length === 0) return;
    await navigator.clipboard.writeText(files[activeFile].content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = async () => {
    if (files.length === 0) return;
    const zip = new JSZip();
    files.forEach((f) => zip.file(f.path, f.content));
    const blob = await zip.generateAsync({ type: "blob" });
    saveAs(blob, "webforge-website.zip");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Top bar */}
      <div className="flex items-center justify-between px-3 sm:px-4 py-2 sm:py-3 border-b border-border bg-card">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md gradient-bg flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-sm sm:text-base">WebForge AI</span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {files.length > 0 && (
            <>
              {/* Device toggles - hidden on very small screens */}
              <div className="hidden sm:flex items-center border border-border rounded-lg overflow-hidden">
                {(Object.entries(DEVICE_SIZES) as [DeviceSize, typeof DEVICE_SIZES[DeviceSize]][]).map(
                  ([key, val]) => (
                    <button
                      key={key}
                      onClick={() => setDevice(key)}
                      className={`p-2 transition-colors ${
                        device === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                      title={val.label}
                    >
                      <val.icon className="w-4 h-4" />
                    </button>
                  )
                )}
              </div>

              {/* View toggles */}
              <div className="flex items-center border border-border rounded-lg overflow-hidden">
                <button
                  onClick={() => setActiveView("preview")}
                  className={`flex items-center gap-1 px-2 sm:px-3 py-2 text-xs sm:text-sm transition-colors ${
                    activeView === "preview" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  <span className="hidden sm:inline">Preview</span>
                </button>
                <button
                  onClick={() => setActiveView("code")}
                  className={`flex items-center gap-1 px-2 sm:px-3 py-2 text-xs sm:text-sm transition-colors ${
                    activeView === "code" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Code2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Code</span>
                </button>
              </div>

              {/* Download */}
              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-2 sm:px-3 py-2 rounded-lg border border-border text-xs sm:text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Download ZIP</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main area */}
      <div className="flex-1 flex overflow-hidden">
        {files.length === 0 && !isGenerating ? (
          /* Empty state — centered prompt */
          <div className="flex-1 flex items-center justify-center mesh-bg">
            <div className="w-full max-w-2xl px-4 sm:px-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center mb-6 sm:mb-8"
              >
                <h1 className="text-2xl sm:text-3xl font-display font-bold mb-2 sm:mb-3">
                  What do you want to build?
                </h1>
                <p className="text-muted-foreground text-sm sm:text-base">
                  Describe your website and AI will generate it for you.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <div className="relative rounded-2xl bg-card border border-border card-shadow overflow-hidden">
                  <textarea
                    ref={textareaRef}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="e.g. A modern portfolio site for a photographer with a gallery, about page, and contact form..."
                    className="w-full bg-transparent px-4 sm:px-6 pt-4 sm:pt-5 pb-14 sm:pb-16 text-foreground placeholder:text-muted-foreground resize-none outline-none min-h-[120px] sm:min-h-[140px] text-sm"
                    rows={4}
                  />
                  <div className="absolute bottom-3 right-3">
                    <button
                      onClick={handleGenerate}
                      disabled={!prompt.trim()}
                      className="gradient-bg text-primary-foreground p-2.5 sm:p-3 rounded-xl disabled:opacity-40 hover:opacity-90 transition-opacity"
                    >
                      <Send className="w-4 sm:w-5 h-4 sm:h-5" />
                    </button>
                  </div>
                </div>

                {/* Quick examples */}
                <div className="flex flex-wrap gap-2 mt-3 sm:mt-4 justify-center">
                  {[
                    "Portfolio for a designer",
                    "SaaS landing page",
                    "Restaurant website",
                    "Blog with dark theme",
                  ].map((ex) => (
                    <button
                      key={ex}
                      onClick={() => setPrompt(ex)}
                      className="px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground text-xs hover:bg-primary/10 hover:text-primary transition-colors"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        ) : (
          /* Builder layout with preview/code + prompt bar */
          <>
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Content area */}
              <div className="flex-1 overflow-hidden relative bg-muted/30">
                <AnimatePresence mode="wait">
                  {activeView === "preview" && (
                    <motion.div
                      key="preview"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="h-full flex items-start justify-center p-2 sm:p-4 overflow-auto"
                    >
                      {files.length > 0 ? (
                        <div
                          className="bg-card rounded-xl border border-border overflow-hidden shadow-lg transition-all duration-300"
                          style={{
                            width: DEVICE_SIZES[device].width,
                            maxWidth: "100%",
                            height: "calc(100vh - 160px)",
                          }}
                        >
                          <iframe
                            srcDoc={previewHtml}
                            className="w-full h-full border-0"
                            title="Preview"
                            sandbox="allow-scripts allow-same-origin allow-popups"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full w-full">
                          <CodeCarouselLoader status={generationStatus} />
                        </div>
                      )}
                    </motion.div>
                  )}
                  {activeView === "code" && (
                    <motion.div
                      key="code"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="h-full flex flex-col overflow-hidden"
                    >
                      {files.length > 0 && (
                        <div className="flex items-center gap-0 border-b border-border bg-card overflow-x-auto">
                          {files.map((f, i) => (
                            <button
                              key={f.path}
                              onClick={() => setActiveFile(i)}
                              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2.5 text-[10px] sm:text-xs font-mono whitespace-nowrap border-b-2 transition-colors ${
                                i === activeFile
                                  ? "border-primary text-foreground bg-background"
                                  : "border-transparent text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <Code2 className="w-3 h-3" />
                              {f.path}
                            </button>
                          ))}
                          <div className="ml-auto flex items-center gap-1 px-2">
                            <button
                              onClick={handleCopy}
                              className="p-1.5 rounded text-muted-foreground hover:text-foreground transition-colors"
                              title="Copy code"
                            >
                              {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      )}
                      <div className="flex-1 overflow-auto">
                        {files.length > 0 ? (
                          <SyntaxHighlighter
                            language="tsx"
                            style={atomOneDark}
                            showLineNumbers
                            customStyle={{
                              margin: 0,
                              borderRadius: 0,
                              minHeight: "100%",
                              fontSize: "12px",
                            }}
                          >
                            {files[activeFile]?.content || ""}
                          </SyntaxHighlighter>
                        ) : isGenerating ? (
                          <div className="p-4 sm:p-6">
                            <pre className="text-xs sm:text-sm text-muted-foreground font-mono whitespace-pre-wrap">
                              {streamedText || "Waiting for AI response..."}
                              <span className="inline-block w-2 h-4 bg-primary ml-1 animate-pulse-glow" />
                            </pre>
                          </div>
                        ) : null}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Generation overlay — now uses CodeCarouselLoader */}
                {isGenerating && files.length === 0 && activeView === "preview" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm">
                    <CodeCarouselLoader status={generationStatus} />
                  </div>
                )}
              </div>

              {/* Bottom prompt bar */}
              {(files.length > 0 || isGenerating) && (
                <div className="border-t border-border bg-card px-3 sm:px-4 py-2 sm:py-3">
                  <div className="flex items-center gap-2 sm:gap-3 max-w-4xl mx-auto">
                    {generationStatus && (
                      <span className="hidden sm:flex text-xs text-muted-foreground items-center gap-1.5 shrink-0">
                        {isGenerating && <Loader2 className="w-3 h-3 animate-spin" />}
                        {generationStatus}
                      </span>
                    )}
                    <div className="flex-1 relative">
                      <textarea
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Ask for changes..."
                        className="w-full bg-secondary rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 pr-12 text-sm text-foreground placeholder:text-muted-foreground resize-none outline-none focus:ring-2 focus:ring-primary/30"
                        rows={1}
                        disabled={isGenerating}
                      />
                      <button
                        onClick={handleGenerate}
                        disabled={!prompt.trim() || isGenerating}
                        className="absolute right-2 top-1/2 -translate-y-1/2 gradient-bg text-primary-foreground p-2 rounded-lg disabled:opacity-40 hover:opacity-90 transition-opacity"
                      >
                        {isGenerating ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Builder;
