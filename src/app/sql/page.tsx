"use client";

import { useState } from "react";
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

type SqlFormatType = "expanded" | "single" | "compact";

function formatSql(sql: string, formatType: SqlFormatType, indent: number): string {
  if (!sql.trim()) return "";

  const space = " ".repeat(indent);

  try {
    // Handle multiple statements
    const statements = sql.split(";").filter((s) => s.trim());
    const formattedStatements = statements.map((statement) => {
      const trimmed = statement.trim();
      if (!trimmed) return "";

      const upperSql = trimmed.toUpperCase();

      // Single line - compact everything
      if (formatType === "single") {
        return trimmed.replace(/\s+/g, " ");
      }

      // Compact - each clause on one line
      if (formatType === "compact") {
        return trimmed
          .replace(/\s+/g, " ")
          .replace(/\s*,\s*/g, ",\n" + space)
          .replace(/\sWHERE\s/g, "\nWHERE ")
          .replace(/\sAND\s/g, "\nAND ")
          .replace(/\sOR\s/g, "\nOR ")
          .replace(/\sORDER BY\s/g, "\nORDER BY ")
          .replace(/\sGROUP BY\s/g, "\nGROUP BY ")
          .replace(/\sHAVING\s/g, "\nHAVING ")
          .replace(/\sLIMIT\s/g, "\nLIMIT ");
      }

      // Expanded format - detailed formatting
      let formatted = "";

      // INSERT statements
      if (upperSql.startsWith("INSERT")) {
        const match = trimmed.match(/INSERT\s+INTO\s+(\w+)\s*\(([^)]+)\)\s*VALUES\s*\((.+)\)/i);
        if (match) {
          const tableName = match[1];
          const columns = match[2];
          const values = match[3];
          const cols = columns.split(",").map((c) => c.trim());
          const vals = values.split(",").map((v) => v.trim());

          formatted = `INSERT INTO ${tableName}\n(${cols.join(",\n" + space)})\nVALUES\n`;
          const valueGroups: string[] = [];

          // Handle multiple value sets (e.g., (1,'a'),(2,'b'))
          const valueSetRegex = /\(([^)]+)\)/g;
          let valueMatch;
          const valueSets: string[] = [];
          while ((valueMatch = valueSetRegex.exec(trimmed)) !== null) {
            valueSets.push(valueMatch[1]);
          }

          if (valueSets.length > 0) {
            const formattedValues = valueSets.map((vs, idx) => {
              const valuesArray = vs.split(",").map((v) => v.trim());
              return (
                "(" +
                valuesArray.map((v, i) => (i === 0 ? v : space + " ".repeat(indent > 4 ? indent - 2 : 2) + v)).join(",\n") +
                ")"
              );
            });
            formatted += formattedValues.join(",\n") + ";";
          } else {
            // Single value set
            const valuesArray = vals.map((v, i) => (i === 0 ? v : space + " ".repeat(indent > 4 ? indent - 2 : 2) + v));
            formatted += "(" + valuesArray.join(",\n") + ");";
          }
          return formatted;
        }

        // Fallback for INSERT without parsed groups
        return trimmed
          .replace(/\s+/g, " ")
          .replace(/\s*VALUES\s*/gi, "\nVALUES ")
          .replace(/\s*,\s*/g, ",\n" + space);
      }

      // SELECT statements
      if (upperSql.startsWith("SELECT")) {
        let result = trimmed;

        // Split major clauses
        result = result
          .replace(/\sSELECT\s/gi, "\nSELECT ")
          .replace(/\sFROM\s/gi, "\nFROM ")
          .replace(/\sWHERE\s/gi, "\nWHERE ")
          .replace(/\sAND\s/gi, "\n  AND ")
          .replace(/\sOR\s/gi, "\n  OR ")
          .replace(/\sORDER BY\s/gi, "\nORDER BY ")
          .replace(/\sGROUP BY\s/gi, "\nGROUP BY ")
          .replace(/\sHAVING\s/gi, "\nHAVING ")
          .replace(/\sLIMIT\s/gi, "\nLIMIT ")
          .replace(/\sJOIN\s/gi, "\nJOIN ")
          .replace(/\sLEFT JOIN\s/gi, "\nLEFT JOIN ")
          .replace(/\sRIGHT JOIN\s/gi, "\nRIGHT JOIN ")
          .replace(/\sINNER JOIN\s/gi, "\nINNER JOIN ")
          .replace(/\sOUTER JOIN\s/gi, "\nOUTER JOIN ")
          .replace(/\sON\s/gi, " ON ");

        // Format comma-separated columns
        result = result.replace(/SELECT\s+/gi, "SELECT ");
        if (result.includes("\n")) {
          const lines = result.split("\n");
          result = lines
            .map((line) => {
              if (line.includes(",") && !line.includes("FROM") && !line.includes("WHERE")) {
                const parts = line.split(",").map((p) => p.trim());
                return parts.join(",\n" + space);
              }
              return line;
            })
            .join("\n");
        }

        return result;
      }

      // UPDATE statements
      if (upperSql.startsWith("UPDATE")) {
        return trimmed
          .replace(/\s+/g, " ")
          .replace(/\sSET\s/gi, "\nSET ")
          .replace(/\sWHERE\s/gi, "\nWHERE ");
      }

      // DELETE statements
      if (upperSql.startsWith("DELETE")) {
        return trimmed
          .replace(/\s+/g, " ")
          .replace(/\sFROM\s/gi, "\nFROM ")
          .replace(/\sWHERE\s/gi, "\nWHERE ");
      }

      // Default: just clean up whitespace and add some formatting
      return trimmed
        .replace(/\s+/g, " ")
        .replace(/\s*,\s*/g, ",\n" + space)
        .replace(/\sWHERE\s/gi, "\nWHERE ")
        .replace(/\sAND\s/gi, "\nAND ")
        .replace(/\sOR\s/gi, "\nOR ");
    });

    // Join statements back
    let result = formattedStatements.filter((s) => s).join(";\n");

    // Apply indentation
    if (formatType === "expanded") {
      const lines = result.split("\n");
      result = lines
        .map((line, idx) => {
          if (idx === 0) return line;
          // Add indentation based on keywords
          if (
            line.match(/^(WHERE|AND|OR|ORDER|GROUP|HAVING|LIMIT|JOIN|LEFT|RIGHT|INNER|SET|FROM)/i)
          ) {
            return space + line;
          }
          return space + line;
        })
        .join("\n");
    }

    return result;
  } catch (e) {
    console.error("SQL formatting error:", e);
    return sql;
  }
}

export default function SqlFormatter() {
  const [inputSql, setInputSql] = useState("");
  const [outputSql, setOutputSql] = useState("");
  const [indent, setIndent] = useState("4");
  const [formatType, setFormatType] = useState<SqlFormatType>("expanded");
  const [isCopied, setIsCopied] = useState(false);

  const sampleSql = "INSERT INTO user VALUES (20,'Ramesh'),(50,'Kamesh'),(30,'Famesh');";

  const handleFormat = () => {
    if (!inputSql.trim()) {
      toast.error("Please enter SQL to format", { position: "top-right" });
      return;
    }
    const indentation = parseInt(indent, 10);
    const formatted = formatSql(inputSql, formatType, indentation);
    setOutputSql(formatted);
  };

  const handleFormatTypeChange = (value: SqlFormatType) => {
    setFormatType(value);
  };

  // Auto-format on changes
  const handleInputChange = (value: string) => {
    setInputSql(value);
    if (value.trim()) {
      const indentation = parseInt(indent, 10);
      const formatted = formatSql(value, formatType, indentation);
      setOutputSql(formatted);
    } else {
      setOutputSql("");
    }
  };

  const handleIndentChange = (value: string) => {
    setIndent(value);
    if (inputSql.trim()) {
      const formatted = formatSql(inputSql, formatType, parseInt(value, 10));
      setOutputSql(formatted);
    }
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(outputSql);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
    toast.success("Copied to clipboard!", { position: "top-right" });
  };

  const handleClear = () => {
    setInputSql("");
    setOutputSql("");
  };

  const handleSampleSql = () => {
    setInputSql(sampleSql);
    const formatted = formatSql(sampleSql, formatType, parseInt(indent, 10));
    setOutputSql(formatted);
  };

  return (
    <div className="flex flex-col min-h-screen bg-zinc-900 text-white font-mono p-4">
      <header className="flex justify-between items-center py-4">
        <h1 className="text-2xl font-bold" inert={true}>
          <Link href="/sql" className="hover:text-cyan-400 transition-colors">
            SQL Formatter
          </Link>
        </h1>
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-cyan-400 border border-zinc-700 rounded-md transition-colors font-medium"
          >
            <FileJson className="w-4 h-4" />
            JSON Formatter
          </Link>
          <Button
            onClick={handleSampleSql}
            className="bg-zinc-800 hover:bg-zinc-700 text-cyan-400 border border-zinc-700 font-medium"
          >
            <Database className="w-4 h-4 mr-2" />
            Sample SQL
          </Button>
        </div>
      </header>

      <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center h-8">
            <Label htmlFor="input-sql" inert={true}>
              Input SQL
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
            id="input-sql"
            className="flex-grow bg-zinc-800 border-zinc-700 text-white resize-none"
            placeholder="Paste your SQL here..."
            value={inputSql}
            onChange={(e) => handleInputChange(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <Label htmlFor="output-sql" inert={true}>
              Output
            </Label>
            <div className="flex items-center gap-3 flex-wrap">
              <Select value={formatType} onValueChange={handleFormatTypeChange}>
                <SelectTrigger className="h-9 w-[140px] bg-zinc-800 border-zinc-700 font-mono">
                  <SelectValue placeholder="Format Type" />
                </SelectTrigger>

                <SelectContent className="bg-zinc-800 text-white border-zinc-700 font-mono">
                  <SelectItem value="expanded">Expanded</SelectItem>
                  <SelectItem value="single">Single Line</SelectItem>
                  <SelectItem value="compact">Compact</SelectItem>
                </SelectContent>
              </Select>

              <Select value={indent} onValueChange={handleIndentChange}>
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
                onClick={handleFormat}
                className="bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700"
              >
                <FileOutput className="w-3.5 h-3.5 mr-1.5" />
                Format
              </Button>

              <Button
                size="sm"
                onClick={() => {
                  setFormatType("single");
                  if (inputSql.trim()) {
                    const formatted = formatSql(inputSql, "single", parseInt(indent, 10));
                    setOutputSql(formatted);
                  }
                }}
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
            id="output-sql"
            className="flex-grow bg-zinc-800 border-zinc-700 text-white resize-none"
            placeholder="Formatted SQL will appear here..."
            value={outputSql}
            readOnly
          />
        </div>
      </div>
    </div>
  );
}
