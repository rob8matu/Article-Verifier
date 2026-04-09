import { useState } from "react";
import { parseExcelPaste } from "./lib/parser";
import { Article, VerificationResult } from "./types";
import { verifyArticle } from "./services/geminiService";
import { Button } from "./components/ui/button";
import { Textarea } from "./components/ui/textarea";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "./components/ui/table";
import { Badge } from "./components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "./components/ui/alert";
import { Separator } from "./components/ui/separator";
import { 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ExternalLink, 
  Search, 
  ClipboardList,
  UserCheck,
  ShieldAlert,
  Download
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "./lib/utils";

export default function App() {
  const [inputText, setInputText] = useState("");
  const [articles, setArticles] = useState<Article[]>([]);
  const [results, setResults] = useState<Record<string, VerificationResult>>({});
  const [isVerifying, setIsVerifying] = useState(false);
  const [currentVerifyingId, setCurrentVerifyingId] = useState<string | null>(null);

  const handleParse = () => {
    const parsed = parseExcelPaste(inputText);
    setArticles(parsed);
    setResults({});
  };

  const handleVerifyAll = async () => {
    setIsVerifying(true);
    const newResults = { ...results };

    for (const article of articles) {
      if (newResults[article.id]) continue;
      
      setCurrentVerifyingId(article.id);
      try {
        // Add a small delay between requests to prevent overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 800));
        
        const result = await verifyArticle(article);
        newResults[article.id] = result;
        setResults({ ...newResults });
      } catch (error) {
        console.error("Verification failed for", article.id, error);
        // Set a failed result so the loop continues and doesn't get stuck
        newResults[article.id] = {
          articleId: article.id,
          isBibliographicallyCorrect: false,
          bibliographicEvidence: [],
          contentAccuracyScore: 0,
          contentAnalysis: "Verifizierung fehlgeschlagen.",
          confidenceScore: 0,
          reasoning: "Die Anfrage hat zu lange gedauert oder wurde abgebrochen.",
          needsHumanReview: true
        };
        setResults({ ...newResults });
      }
    }

    setCurrentVerifyingId(null);
    setIsVerifying(false);
  };

  const handleExportCSV = () => {
    if (articles.length === 0) return;

    const headers = [
      "#", "Domain", "Topic", "Article Title", "Authors", "Journal / Publisher", 
      "Year", "Short Description", "Key Messages / Focus", "Theory / Framework",
      "Biblio Correct", "Confidence Score", "Reasoning", "Evidence Links", "Needs Review"
    ];

    const rows = articles.map(article => {
      const result = results[article.id];
      return [
        article.index,
        article.domain,
        article.topic,
        article.title,
        article.authors,
        article.journal,
        article.year,
        article.shortDescription,
        article.keyMessages,
        article.theory,
        result ? (result.isBibliographicallyCorrect ? "YES" : "NO") : "N/A",
        result ? `${result.confidenceScore}%` : "N/A",
        result ? result.reasoning.replace(/"/g, '""') : "N/A",
        result ? result.bibliographicEvidence.join("; ") : "N/A",
        result ? (result.needsHumanReview ? "YES" : "NO") : "N/A"
      ].map(val => `"${val}"`).join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `biblio_verification_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 90) return "bg-emerald-500/10 text-emerald-600 border-emerald-200";
    if (score >= 70) return "bg-amber-500/10 text-amber-600 border-amber-200";
    return "bg-rose-500/10 text-rose-600 border-rose-200";
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans p-6 md:p-12">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <header className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">BiblioVerify AI</h1>
          </div>
          <p className="text-slate-500 max-w-2xl">
            Automatisierte Überprüfung bibliografischer Daten und Inhaltsanalyse Ihrer wissenschaftlichen Artikel. 
            Kopieren Sie einfach Ihre Excel-Zeilen hierher.
          </p>
        </header>

        {/* Input Section */}
        <Card className="border-none shadow-sm bg-white overflow-hidden">
          <CardHeader className="border-bottom bg-slate-50/50">
            <CardTitle className="text-lg flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-indigo-600" />
              Datenimport
            </CardTitle>
            <CardDescription>
              Fügen Sie Ihre Excel-Zeilen (Tab-getrennt) hier ein.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <Textarea
              placeholder="1	Cognitive Psychology	Cognitive Load Theory..."
              className="min-h-[150px] font-mono text-sm bg-slate-50 border-slate-200 focus:ring-indigo-500"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <div className="flex gap-3">
              <Button 
                onClick={handleParse} 
                variant="outline"
                className="border-slate-200 hover:bg-slate-50"
              >
                Vorschau generieren
              </Button>
              <Button 
                onClick={handleVerifyAll} 
                disabled={articles.length === 0 || isVerifying}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifizierung läuft...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Alle verifizieren
                  </>
                )}
              </Button>
              {Object.keys(results).length > 0 && (
                <Button 
                  onClick={handleExportCSV} 
                  variant="outline"
                  className="border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                >
                  <Download className="mr-2 h-4 w-4" />
                  CSV Export
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Results Section */}
        {articles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-800">Artikelliste ({articles.length})</h2>
              {isVerifying && (
                <Badge variant="outline" className="animate-pulse bg-indigo-50 text-indigo-700 border-indigo-200">
                  Analysiere Artikel...
                </Badge>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="w-[50px]">#</TableHead>
                    <TableHead className="w-[300px]">Titel & Autoren</TableHead>
                    <TableHead>Journal & Jahr</TableHead>
                    <TableHead className="text-center">Biblio Status</TableHead>
                    <TableHead className="text-center">Confidence</TableHead>
                    <TableHead className="text-right">Aktion</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence mode="popLayout">
                    {articles.map((article) => {
                      const result = results[article.id];
                      const verifying = currentVerifyingId === article.id;

                      return (
                        <TableRow key={article.id} className="group hover:bg-slate-50/50 transition-colors">
                          <TableCell className="font-medium text-slate-400">{article.index}</TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="font-semibold text-slate-900 line-clamp-1">{article.title}</div>
                              <div className="text-xs text-slate-500">{article.authors}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              <span className="font-medium">{article.journal}</span>
                              <span className="text-slate-400 ml-2">({article.year})</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            {verifying ? (
                              <Loader2 className="w-5 h-5 animate-spin mx-auto text-indigo-500" />
                            ) : result ? (
                              result.isBibliographicallyCorrect ? (
                                <CheckCircle2 className="w-5 h-5 mx-auto text-emerald-500" />
                              ) : (
                                <AlertCircle className="w-5 h-5 mx-auto text-rose-500" />
                              )
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {result ? (
                              <Badge className={cn("font-mono", getConfidenceColor(result.confidenceScore))}>
                                {result.confidenceScore}%
                              </Badge>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50">
                              Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </AnimatePresence>
                </TableBody>
              </Table>
            </div>

            {/* Detailed Results Display (Selected or All) */}
            <div className="grid grid-cols-1 gap-6 mt-8">
              {articles.map((article) => {
                const result = results[article.id];
                if (!result) return null;

                return (
                  <motion.div
                    key={`detail-${article.id}`}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-4"
                  >
                    <Card className={cn(
                      "border-l-4",
                      result.needsHumanReview ? "border-l-rose-500" : "border-l-emerald-500"
                    )}>
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <CardTitle className="text-xl">{article.title}</CardTitle>
                            <CardDescription>{article.authors} • {article.journal} ({article.year})</CardDescription>
                          </div>
                          {result.needsHumanReview && (
                            <Badge variant="destructive" className="flex items-center gap-1">
                              <UserCheck className="w-3 h-3" />
                              Human Review Needed
                            </Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Bibliographic Analysis */}
                          <div className="space-y-3">
                            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Bibliografische Evidenz</h4>
                            <div className="space-y-2">
                              {result.bibliographicEvidence.map((link, i) => {
                                let hostname = "Link";
                                try {
                                  hostname = new URL(link).hostname;
                                } catch (e) {
                                  console.warn("Invalid URL from AI:", link);
                                }
                                return (
                                  <a 
                                    key={i} 
                                    href={link} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 text-sm text-indigo-600 hover:underline bg-indigo-50/50 p-2 rounded border border-indigo-100"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    {hostname}
                                  </a>
                                );
                              })}
                              {result.bibliographicEvidence.length === 0 && (
                                <p className="text-sm text-slate-400 italic">Keine Links gefunden.</p>
                              )}
                            </div>
                          </div>

                          {/* Content Analysis */}
                          <div className="space-y-3">
                            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Inhaltsanalyse (Abstract-Check)</h4>
                            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-sm leading-relaxed text-slate-700">
                              {result.contentAnalysis}
                            </div>
                          </div>
                        </div>

                        <Separator className="bg-slate-100" />

                        {/* Reasoning & Corrections */}
                        <div className="space-y-4">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-500">Begründung</h4>
                            <Badge variant="outline" className={getConfidenceColor(result.confidenceScore)}>
                              Confidence: {result.confidenceScore}%
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-600 italic">"{result.reasoning}"</p>

                          {result.suggestedCorrections && Object.keys(result.suggestedCorrections).length > 0 && (
                            <Alert className="bg-amber-50 border-amber-200 text-amber-800">
                              <AlertCircle className="h-4 w-4 text-amber-600" />
                              <AlertTitle className="font-semibold">Vorgeschlagene Korrekturen</AlertTitle>
                              <AlertDescription className="mt-2 text-xs grid grid-cols-1 md:grid-cols-2 gap-2">
                                {Object.entries(result.suggestedCorrections).map(([key, value]) => (
                                  <div key={key} className="flex flex-col gap-1 p-2 bg-white/50 rounded border border-amber-100">
                                    <span className="font-bold uppercase text-[10px] text-amber-600">{key}</span>
                                    <span className="line-clamp-2">{value as string}</span>
                                  </div>
                                ))}
                              </AlertDescription>
                            </Alert>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Empty State */}
        {articles.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center">
              <ClipboardList className="w-10 h-10 text-slate-300" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-slate-900">Keine Daten vorhanden</h3>
              <p className="text-slate-500 max-w-xs">Fügen Sie oben Ihre Excel-Zeilen ein, um mit der Analyse zu beginnen.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
