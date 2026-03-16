"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { FileJson, FileOutput, Minimize2, Copy, Trash2, Database } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Home() {
  const [inputJson, setInputJson] = useState("");
  const [outputJson, setOutputJson] = useState("");
  const [indent, setIndent] = useState("2");
  const [isMinified, setIsMinified] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [showError, setShowError] = useState(false);

  const sampleJson = {
    name: "John Doe",
    age: 30,
    isStudent: false,
    courses: [
      { title: "History", credits: 3 },
      { title: "Math", credits: 4 },
    ],
    address: null,
  };

  useEffect(() => {
    if (inputJson.trim() === "") {
      setOutputJson("");
      return;
    }

    // Only validate and show errors if explicitly triggered
    if (showError) {
      try {
        const parsed = JSON.parse(inputJson);
        const indentation = isMinified ? 0 : parseInt(indent, 10);
        const formatted = JSON.stringify(parsed, null, indentation);
        setOutputJson(formatted);
      } catch (e: any) {
        toast.error(`Invalid JSON: ${e.message}`, { position: "top-right" });
        setOutputJson("");
      }
      // Reset showError after checking
      setShowError(false);
      return;
    }

    // When not showing errors, just format valid JSON
    try {
      const parsed = JSON.parse(inputJson);
      const indentation = isMinified ? 0 : parseInt(indent, 10);
      const formatted = JSON.stringify(parsed, null, indentation);
      setOutputJson(formatted);
    } catch {
      // Silently fail - don't show error while typing
      setOutputJson("");
    }
  }, [inputJson, indent, isMinified, showError]);

  const handleToggleMinify = () => {
    setShowError(true);
    setIsMinified(true);
  };

  const handleToggleFormat = () => {
    setShowError(true);
    setIsMinified(false);
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(outputJson);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleClear = () => {
    setInputJson("");
    setOutputJson("");
    setShowError(false);
  };

  const handleSampleJson = () => {
    setInputJson(JSON.stringify(sampleJson));
  };

  return (
    <div className="flex flex-col min-h-screen bg-zinc-900 text-white font-mono p-4">
      <header className="flex justify-between items-center py-4">
        <h1 className="text-2xl font-bold" inert={true}>
          <Link href="/" className="hover:text-cyan-400 transition-colors">
            JSON Formatter
          </Link>
        </h1>
        <div className="flex items-center gap-4">
          <Link
            href="/sql"
            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-cyan-400 border border-zinc-700 rounded-md transition-colors font-medium"
          >
            <Database className="w-4 h-4" />
            SQL Formatter
          </Link>
          <Button
            onClick={handleSampleJson}
            className="bg-zinc-800 hover:bg-zinc-700 text-cyan-400 border border-zinc-700 font-medium"
          >
            <FileJson className="w-4 h-4 mr-2" />
            Sample JSON
          </Button>
        </div>
      </header>

      <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center h-8">
            <Label htmlFor="input-json" inert={true}>
              Input JSON
            </Label>
            <Button
              onClick={handleClear}
              size="sm"
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-medium transition-colors duration-150"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              Clear
            </Button>
          </div>
          <Textarea
            id="input-json"
            className="flex-grow bg-zinc-800 border-zinc-700 text-white resize-none"
            placeholder="Paste your JSON here..."
            value={inputJson}
            onChange={(e) => setInputJson(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <Label htmlFor="output-json" inert={true}>
              Output
            </Label>
            <div className="flex items-center gap-3">
              <Select value={indent} onValueChange={setIndent}>
                <SelectTrigger className="h-9 w-[140px] bg-zinc-800 border-zinc-700 font-mono">
                  <SelectValue placeholder="Indentation" />
                </SelectTrigger>

                <SelectContent className="bg-zinc-800 text-white border-zinc-700 font-mono">
                  <SelectItem value="2">2 Spaces</SelectItem>
                  <SelectItem value="4">4 Spaces</SelectItem>
                  <SelectItem value="6">6 Spaces</SelectItem>
                  <SelectItem value="8">8 Spaces</SelectItem>
                </SelectContent>
              </Select>

              {/* Divider */}
              <div className="h-6 w-px bg-zinc-700" />

              <Button
                size="sm"
                onClick={handleToggleFormat}
                className="bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700"
              >
                <FileOutput className="w-3.5 h-3.5 mr-1.5" />
                Format
              </Button>

              <Button
                size="sm"
                onClick={handleToggleMinify}
                className="bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700"
              >
                <Minimize2 className="w-3.5 h-3.5 mr-1.5" />
                Minify
              </Button>

              <Button
                size="sm"
                onClick={handleCopyToClipboard}
                className="bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700"
              >
                <Copy className="w-3.5 h-3.5 mr-1.5" />
                {isCopied ? "Copied!" : "Copy"}
              </Button>
            </div>
          </div>
          <Textarea
            id="output-json"
            className="flex-grow bg-zinc-800 border-zinc-700 text-white resize-none"
            placeholder="Formatted JSON will appear here..."
            value={outputJson}
            readOnly
          />
        </div>
      </div>
    </div>
  );
}
