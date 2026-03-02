import React, { useState, useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";
import ReactMarkdown from "react-markdown";
import {
  Save,
  FolderOpen,
  Play,
  Trash2,
  Download,
  FileText,
  X,
  Plus,
  Sparkles,
  Send,
  Loader2,
  ClipboardPaste,
} from "lucide-react";

interface SavedFile {
  name: string;
  content: string;
  language: string;
  savedAt: string;
}

const STORAGE_KEY = "webforge-practice-files";

const LANGUAGE_MAP: Record<string, string> = {
  js: "javascript", jsx: "javascript", ts: "typescript", tsx: "typescript",
  py: "python", rb: "ruby", java: "java", c: "c", cpp: "cpp", cs: "csharp",
  go: "go", rs: "rust", php: "php", html: "html", css: "css", json: "json",
  xml: "xml", md: "markdown", sql: "sql", sh: "shell", yaml: "yaml",
  yml: "yaml", swift: "swift", kt: "kotlin", dart: "dart", lua: "lua", r: "r",
};

const getLanguageFromFilename = (filename: string): string => {
  const ext = filename.split(".").pop()?.toLowerCase() || "";
  return LANGUAGE_MAP[ext] || "plaintext";
};

const PracticeCodeEditor: React.FC = () => {
  const [code, setCode] = useState<string>("// Start coding here...\nconsole.log('Hello, World!');\n");
  const [filename, setFilename] = useState("untitled.js");
  const [language, setLanguage] = useState("javascript");
  const [output, setOutput] = useState<string>("");
  const [showFiles, setShowFiles] = useState(false);
  const [savedFiles, setSavedFiles] = useState<SavedFile[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const outputRef = useRef<HTMLDivElement>(null);

  // AI state
  const [showAI, setShowAI] = useState(false);
  const [aiResponse, setAiResponse] = useState("");
  const [aiQuestion, setAiQuestion] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const aiPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try { setSavedFiles(JSON.parse(stored)); } catch {}
    }
  }, []);

  useEffect(() => {
    setLanguage(getLanguageFromFilename(filename));
  }, [filename]);

  const handleSave = () => {
    const file: SavedFile = { name: filename, content: code, language, savedAt: new Date().toISOString() };
    const existing = savedFiles.filter((f) => f.name !== filename);
    const updated = [file, ...existing];
    setSavedFiles(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setOutput(`✅ File "${filename}" saved successfully!`);
  };

  const handleOpen = (file: SavedFile) => {
    setCode(file.content);
    setFilename(file.name);
    setShowFiles(false);
    setOutput(`📂 Opened "${file.name}"`);
  };

  const handleDelete = (name: string) => {
    const updated = savedFiles.filter((f) => f.name !== name);
    setSavedFiles(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setOutput(`🗑️ Deleted "${name}"`);
  };

  const handleDownload = (file: SavedFile) => {
    const blob = new Blob([file.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
    setOutput(`📥 Downloaded "${file.name}"`);
  };

  const handleRun = async () => {
    setIsRunning(true);
    setOutput("");

    if (language === "html") {
      const cssFiles = savedFiles.filter((f) => getLanguageFromFilename(f.name) === "css");
      let htmlContent = code;
      if (cssFiles.length > 0) {
        const cssBlock = cssFiles.map((f) => `<style>/* ${f.name} */\n${f.content}</style>`).join("\n");
        if (htmlContent.includes("</head>")) {
          htmlContent = htmlContent.replace("</head>", `${cssBlock}\n</head>`);
        } else if (htmlContent.includes("<html")) {
          htmlContent = htmlContent.replace(/(<html[^>]*>)/i, `$1\n<head>${cssBlock}</head>`);
        } else {
          htmlContent = `<head>${cssBlock}</head>\n${htmlContent}`;
        }
      }
      const win = window.open("", "_blank");
      if (win) { win.document.write(htmlContent); win.document.close(); }
      setOutput(cssFiles.length > 0 ? `🌐 Opened HTML with CSS: ${cssFiles.map((f) => f.name).join(", ")}` : "🌐 Opened HTML in new tab.");
      setIsRunning(false);
      return;
    }

    if (language === "css") {
      setOutput("💡 CSS files are auto-linked when you run an HTML file. Save this CSS file first, then run your HTML file.");
      setIsRunning(false);
      return;
    }

    if (language === "javascript" || language === "typescript") {
      const logs: string[] = [];
      const fakeConsole = {
        log: (...args: any[]) => logs.push(args.map(String).join(" ")),
        error: (...args: any[]) => logs.push("❌ " + args.map(String).join(" ")),
        warn: (...args: any[]) => logs.push("⚠️ " + args.map(String).join(" ")),
        info: (...args: any[]) => logs.push("ℹ️ " + args.map(String).join(" ")),
        table: (...args: any[]) => logs.push(JSON.stringify(args, null, 2)),
      };
      try {
        let execCode = code;
        if (language === "typescript") {
          execCode = code.replace(/:\s*\w+(\[\])?/g, "").replace(/interface\s+\w+\s*\{[^}]*\}/g, "").replace(/type\s+\w+\s*=\s*[^;]+;/g, "");
        }
        const fn = new Function("console", execCode);
        fn(fakeConsole);
        setOutput(logs.length > 0 ? logs.join("\n") : "✅ Code executed successfully (no output).");
      } catch (err: any) {
        setOutput(`❌ Error: ${err.message}`);
      }
      setIsRunning(false);
      return;
    }

    if (language === "python") {
      setOutput("⏳ Loading Python runtime (Pyodide)...");
      try {
        const pyodideModule = await (Function('return import("https://cdn.jsdelivr.net/pyodide/v0.25.1/full/pyodide.mjs")')() as Promise<any>);
        const pyodide = await pyodideModule.loadPyodide({ indexURL: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/" });
        pyodide.runPython(`import sys\nfrom io import StringIO\nsys.stdout = StringIO()\nsys.stderr = StringIO()`);
        try {
          pyodide.runPython(code);
          const stdout = pyodide.runPython("sys.stdout.getvalue()");
          const stderr = pyodide.runPython("sys.stderr.getvalue()");
          let result = "";
          if (stdout) result += stdout;
          if (stderr) result += (result ? "\n" : "") + "⚠️ " + stderr;
          setOutput(result || "✅ Python code executed successfully (no output).");
        } catch (pyErr: any) {
          setOutput(`❌ Python Error:\n${pyErr.message}`);
        }
      } catch (loadErr: any) {
        setOutput(`❌ Failed to load Python runtime: ${loadErr.message}`);
      }
      setIsRunning(false);
      return;
    }

    setOutput(`⚠️ Running "${language}" is not supported in-browser.\nYou can still write, save, and download your code.`);
    setIsRunning(false);
  };

  const handleAskAI = async (question?: string) => {
    setIsAiLoading(true);
    setAiResponse("");
    setShowAI(true);

    try {
      const resp = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-code`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            code,
            language,
            filename,
            question: question || undefined,
            output: output || undefined,
          }),
        }
      );

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "AI analysis failed" }));
        setAiResponse(`❌ ${err.error || "AI analysis failed"}`);
        setIsAiLoading(false);
        return;
      }

      if (!resp.body) {
        setAiResponse("❌ No response from AI");
        setIsAiLoading(false);
        return;
      }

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
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              fullText += content;
              setAiResponse(fullText);
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Flush remaining buffer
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
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              fullText += content;
              setAiResponse(fullText);
            }
          } catch {}
        }
      }

      if (!fullText) setAiResponse("No response from AI. Please try again.");
    } catch (e: any) {
      setAiResponse(`❌ Error: ${e.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAIQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim() && !isAiLoading) {
      handleAskAI();
    } else if (aiQuestion.trim() && !isAiLoading) {
      handleAskAI(aiQuestion.trim());
      setAiQuestion("");
    }
  };

  const extractCodeFromAI = (): string | null => {
    if (!aiResponse) return null;
    const codeBlockRegex = /```[\w]*\n([\s\S]*?)```/g;
    const matches = [...aiResponse.matchAll(codeBlockRegex)];
    if (matches.length === 0) return null;
    // Return the largest code block (most likely the full solution)
    return matches.reduce((a, b) => (a[1].length >= b[1].length ? a : b))[1].trim();
  };

  const handleApplyCode = () => {
    const extracted = extractCodeFromAI();
    if (extracted) {
      setCode(extracted);
      setOutput("✅ Code from AI applied to editor.");
    } else {
      setOutput("⚠️ No code block found in AI response.");
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] text-foreground overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 px-2 sm:px-3 py-2 border-b border-border bg-card shrink-0">
        <input
          type="text"
          value={filename}
          onChange={(e) => setFilename(e.target.value)}
          className="bg-secondary text-foreground text-xs font-mono px-2 sm:px-3 py-1.5 rounded-md border border-border outline-none focus:ring-2 focus:ring-primary/30 w-32 sm:w-48"
          placeholder="filename.ext"
        />
        <span className="text-[10px] sm:text-xs text-muted-foreground capitalize px-2 py-1 rounded bg-secondary hidden sm:inline">
          {language}
        </span>

        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => { setShowAI(!showAI); if (!showAI && !aiResponse) handleAskAI(); }}
            disabled={isAiLoading}
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              showAI
                ? "bg-violet-600 text-white"
                : "bg-violet-600/20 text-violet-400 hover:bg-violet-600/30"
            } disabled:opacity-50`}
            title="Ask AI for help"
          >
            {isAiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">AI</span>
          </button>
          <button
            onClick={handleRun}
            disabled={isRunning}
            className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition-colors disabled:opacity-50"
            title="Run code"
          >
            <Play className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Run</span>
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-medium transition-colors"
            title="Save file"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Save</span>
          </button>
          <button
            onClick={() => setShowFiles(!showFiles)}
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              showFiles ? "bg-accent text-accent-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"
            }`}
            title="Saved files"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Files</span>
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col sm:flex-row overflow-hidden relative min-h-0">
        {/* Editor */}
        <div className={`overflow-hidden min-h-0 ${output ? "h-[50vh] sm:flex-1 sm:h-auto" : "flex-1"}`}>
          <Editor
            height="100%"
            language={language}
            value={code}
            onChange={(val) => setCode(val || "")}
            theme="vs-dark"
            options={{
              fontSize: 13,
              minimap: { enabled: false },
              padding: { top: 12 },
              scrollBeyondLastLine: false,
              wordWrap: "on",
              automaticLayout: true,
              tabSize: 2,
              lineNumbers: "on",
              renderWhitespace: "selection",
              bracketPairColorization: { enabled: true },
              suggestOnTriggerCharacters: true,
              quickSuggestions: true,
              autoClosingBrackets: "always",
              autoClosingQuotes: "always",
              autoClosingTags: true,
              autoIndent: "full",
            }}
          />
        </div>

        {/* AI Panel */}
        {showAI && (
          <>
            <div
              className="sm:hidden fixed inset-0 bg-black/50 z-40"
              onClick={() => setShowAI(false)}
            />
            <div className="fixed sm:relative right-0 top-0 bottom-0 w-80 sm:w-96 border-l border-border bg-card flex flex-col z-50 sm:z-auto animate-in slide-in-from-right-5">
              <div className="flex items-center justify-between px-3 py-2 border-b border-border shrink-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-violet-400" /> AI Assistant
                </h3>
              </div>
              <div className="flex items-center gap-1">
                {aiResponse && !isAiLoading && (
                  <button
                    onClick={handleApplyCode}
                    className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 transition-colors"
                    title="Apply code from AI response to editor"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    Apply Code
                  </button>
                )}
                <button onClick={() => setShowAI(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>
              </div>

              {/* AI Response */}
              <div ref={aiPanelRef} className="flex-1 overflow-auto p-3 min-h-0">
                {isAiLoading && !aiResponse && (
                  <div className="flex items-center gap-2 text-muted-foreground text-sm py-4 justify-center">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing your code...
                  </div>
                )}
                {aiResponse && (
                  <div className="prose prose-sm prose-invert max-w-none text-sm leading-relaxed [&_pre]:bg-[#1e1e2e] [&_pre]:rounded-lg [&_pre]:p-3 [&_pre]:overflow-x-auto [&_pre]:text-xs [&_code]:text-violet-300 [&_code]:text-xs [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm [&_p]:text-muted-foreground [&_li]:text-muted-foreground [&_strong]:text-foreground">
                    <ReactMarkdown>{aiResponse}</ReactMarkdown>
                    {isAiLoading && <span className="inline-block w-1.5 h-3.5 bg-violet-400 animate-pulse ml-0.5" />}
                  </div>
                )}
                {!isAiLoading && !aiResponse && (
                  <div className="text-center text-muted-foreground text-sm py-8">
                    <Sparkles className="w-8 h-8 mx-auto mb-3 text-violet-400/50" />
                    <p>Click the AI button or ask a question to analyze your code.</p>
                  </div>
                )}
              </div>

              {/* Question input */}
              <form onSubmit={handleAIQuestionSubmit} className="p-2 border-t border-border shrink-0">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={aiQuestion}
                    onChange={(e) => setAiQuestion(e.target.value)}
                    placeholder="Ask about your code..."
                    className="flex-1 bg-secondary text-foreground text-xs px-3 py-2 rounded-md border border-border outline-none focus:ring-2 focus:ring-violet-500/30"
                    disabled={isAiLoading}
                  />
                  <button
                    type="submit"
                    disabled={isAiLoading}
                    className="px-3 py-2 rounded-md bg-violet-600 hover:bg-violet-700 text-white transition-colors disabled:opacity-50"
                    title={aiQuestion.trim() ? "Ask AI" : "Analyze code"}
                  >
                    {isAiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </form>
            </div>
          </>
        )}

        {/* Files panel */}
        {showFiles && (
          <>
            <div
              className="sm:hidden fixed inset-0 bg-black/50 z-40"
              onClick={() => setShowFiles(false)}
            />
            <div className="fixed sm:relative right-0 top-0 bottom-0 w-64 sm:w-72 border-l border-border bg-card flex flex-col z-50 sm:z-auto animate-in slide-in-from-right-5">
              <div className="flex items-center justify-between px-3 py-2 border-b border-border">
                <h3 className="text-sm font-semibold flex items-center gap-1.5">
                  <FileText className="w-4 h-4" /> Saved Files
                </h3>
                <button onClick={() => setShowFiles(false)} className="p-1 rounded hover:bg-secondary text-muted-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-auto p-2">
                {savedFiles.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-8">
                    No saved files yet.<br />Write some code and click Save!
                  </p>
                ) : (
                  <div className="space-y-1">
                    {savedFiles.map((file) => (
                      <div key={file.name} className="group rounded-lg border border-border bg-secondary/50 p-2">
                        <div className="flex items-center gap-2 mb-1.5">
                          <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="text-xs font-mono text-foreground truncate flex-1">{file.name}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground mb-2">{new Date(file.savedAt).toLocaleString()}</p>
                        <div className="flex items-center gap-1">
                          <button onClick={() => handleOpen(file)} className="flex-1 px-2 py-1 text-[11px] rounded bg-primary/10 text-primary hover:bg-primary/20 transition-colors">Open</button>
                          <button onClick={() => handleDownload(file)} className="flex-1 px-2 py-1 text-[11px] rounded bg-accent text-accent-foreground hover:bg-accent/80 transition-colors">Download</button>
                          <button onClick={() => handleDelete(file.name)} className="px-2 py-1 text-[11px] rounded bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="p-2 border-t border-border">
                <button
                  onClick={() => { setCode("// New file\n"); setFilename("untitled.js"); setShowFiles(false); setOutput(""); }}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-secondary text-secondary-foreground text-xs hover:bg-accent transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> New File
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Output panel */}
      {output && (
        <div ref={outputRef} className="flex-1 sm:flex-none border-t border-border bg-[#1a1a2e] px-3 sm:px-4 py-2 sm:min-h-[60px] sm:max-h-36 overflow-auto">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] text-muted-foreground font-semibold uppercase tracking-wider">Output</span>
            <button onClick={() => setOutput("")} className="text-muted-foreground hover:text-foreground p-1">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <pre className="text-[11px] sm:text-xs font-mono text-green-400 whitespace-pre-wrap break-words leading-relaxed">{output}</pre>
        </div>
      )}
    </div>
  );
};

export default PracticeCodeEditor;
