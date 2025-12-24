
import React, { useState, useRef } from 'react';
import { 
  Camera, Image as ImageIcon, AlertTriangle, Download, 
  RotateCcw, ShieldCheck, Target, Info, ArrowRight,
  ShieldAlert, ClipboardCheck
} from 'lucide-react';
import { AuditResult } from './types';
import { analyzeUI } from './services/gemini';
import { jsPDF } from 'jspdf';

const App: React.FC = () => {
  const [fileData, setFileData] = useState<{ base64: string; mimeType: string; name: string } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setFileData({
          base64: reader.result as string,
          mimeType: file.type,
          name: file.name
        });
        setResult(null);
        setSelectedIssueId(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const startAnalysis = async () => {
    if (!fileData) return;
    setIsAnalyzing(true);
    try {
      const audit = await analyzeUI(fileData.base64, fileData.mimeType);
      setResult(audit);
    } catch (error) {
      console.error("Erro:", error);
      alert("Erro na análise SST. Verifique sua conexão.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generatePDF = () => {
    if (!result || !fileData) return;
    
    const doc = new jsPDF();
    let y = 20;

    // Cabeçalho
    doc.setFontSize(22);
    doc.setTextColor(16, 185, 129); // SST Green
    doc.text('RELATÓRIO DE INSPEÇÃO SST', 105, y, { align: 'center' });
    y += 10;
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Data: ${new Date().toLocaleDateString()} | Foto: ${fileData.name}`, 105, y, { align: 'center' });
    y += 15;

    // --- ANEXAR A FOTO COM CÍRCULOS NO PDF ---
    try {
      const imgWidth = 170;
      const imgHeight = 90; 
      const startX = 20;
      const startY = y;

      // Adiciona a imagem base
      doc.addImage(fileData.base64, 'JPEG', startX, startY, imgWidth, imgHeight);

      // Desenha os círculos sobre a imagem no PDF
      result.issues.forEach((issue, index) => {
        const circleX = startX + (issue.x / 100) * imgWidth;
        const circleY = startY + (issue.y / 100) * imgHeight;
        
        // Círculo Externo (Vermelho)
        doc.setDrawColor(220, 38, 38); // Vermelho
        doc.setLineWidth(0.8);
        doc.circle(circleX, circleY, 4, 'S');

        // Ponto Central e Número
        doc.setFillColor(220, 38, 38);
        doc.circle(circleX, circleY, 1.2, 'F');
        
        // Opcional: Adicionar número ao lado do círculo para referência
        doc.setFontSize(7);
        doc.setTextColor(255, 255, 255);
        doc.text((index + 1).toString(), circleX - 0.5, circleY + 0.5);
      });

      y += imgHeight + 15;
    } catch (e) {
      console.error("Erro ao anexar imagem ao PDF:", e);
    }

    // Indicadores
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Indicadores de Segurança', 20, y);
    y += 8;
    
    doc.setFontSize(10);
    doc.setTextColor(80);
    doc.text(`Nível de Conformidade Geral: ${result.overallScore}%`, 20, y);
    y += 6;
    doc.text(`Prevenção de Riscos: ${result.healthCheck.riskPrevention}%`, 20, y);
    y += 12;

    // Parecer
    doc.setFontSize(14);
    doc.setTextColor(16, 185, 129);
    doc.text('Parecer do Inspetor IA', 20, y);
    y += 8;
    
    doc.setFontSize(9);
    doc.setTextColor(60);
    const summaryLines = doc.splitTextToSize(result.summary, 170);
    doc.text(summaryLines, 20, y);
    y += summaryLines.length * 5 + 10;

    // Detalhamento das Irregularidades
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text('Detalhamento das Irregularidades (NRs)', 20, y);
    y += 10;

    result.issues.forEach((issue, index) => {
      if (y > 250) {
        doc.addPage();
        y = 20;
      }
      
      doc.setFontSize(11);
      doc.setTextColor(220, 38, 38); // Warning Red
      doc.text(`${index + 1}. ${issue.title} [${issue.normReference}]`, 20, y);
      y += 6;
      
      doc.setFontSize(9);
      doc.setTextColor(80);
      const descLines = doc.splitTextToSize(`Risco: ${issue.description}`, 170);
      doc.text(descLines, 20, y);
      y += descLines.length * 4 + 4;
      
      doc.setTextColor(5, 150, 105); // Action Green
      const recLines = doc.splitTextToSize(`Ação Corretiva: ${issue.recommendation}`, 170);
      doc.text(recLines, 20, y);
      y += recLines.length * 4 + 10;
    });

    doc.save(`inspecao-sst-${new Date().getTime()}.pdf`);
  };

  const reset = () => {
    setFileData(null);
    setResult(null);
    setIsAnalyzing(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 selection:bg-emerald-500/30">
      <header className="h-16 border-b border-slate-800 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-50 px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <ShieldCheck className="text-white w-6 h-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-black tracking-tight uppercase">SST <span className="text-emerald-400">Auditoria</span></span>
            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Segurança do Trabalho IA</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {fileData && (
            <button onClick={reset} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all">
              <RotateCcw size={18} />
            </button>
          )}
          {result && (
            <button 
              onClick={generatePDF}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg text-sm font-bold shadow-lg shadow-emerald-600/20 transition-all"
            >
              <Download size={16} />
              Exportar Inspeção com Foto
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <div className="flex-1 overflow-auto bg-[radial-gradient(#10b981_0.5px,transparent_0.5px)] [background-size:32px_32px] flex flex-col items-center p-6 lg:p-12 relative">
          {!fileData ? (
            <div className="mt-10 max-w-lg w-full flex flex-col gap-8">
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-full aspect-video border-2 border-dashed border-slate-800 rounded-3xl flex flex-col items-center justify-center gap-6 hover:border-emerald-500 hover:bg-emerald-950/20 transition-all cursor-pointer group"
              >
                <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500 border border-slate-800 text-slate-500 group-hover:text-emerald-400">
                  <Camera size={28} />
                </div>
                <div className="text-center">
                  <h3 className="text-lg font-bold">Anexar Foto de Inspeção</h3>
                  <p className="text-slate-500 text-sm mt-1">Capture ou envie imagem do canteiro ou posto de trabalho</p>
                </div>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
              </div>

              <div className="p-6 bg-slate-900/50 border border-slate-800 rounded-2xl">
                <div className="flex items-center gap-2 mb-4">
                  <ClipboardCheck className="text-emerald-500" size={20} />
                  <h4 className="text-sm font-bold uppercase tracking-widest text-slate-300">NRs Monitoradas</h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['NR-1', 'NR-6', 'NR-10', 'NR-12', 'NR-18', 'NR-35'].map(nr => (
                    <span key={nr} className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-black rounded-lg">
                      {nr}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="relative inline-block shadow-2xl rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
              <img src={fileData.base64} alt="Área de Inspeção" className="max-w-full max-h-[80vh] object-contain block" />
              
              {result && (
                <svg className="absolute top-0 left-0 w-full h-full pointer-events-none drop-shadow-2xl">
                  {result.issues.map((issue) => (
                    <g 
                      key={issue.id} 
                      className="pointer-events-auto cursor-help"
                      onClick={() => setSelectedIssueId(issue.id)}
                    >
                      <circle
                        cx={`${issue.x}%`}
                        cy={`${issue.y}%`}
                        r="25"
                        fill="rgba(239, 68, 68, 0.2)"
                        stroke="#ef4444"
                        strokeWidth="3"
                        className={`transition-all duration-300 ${selectedIssueId === issue.id ? 'stroke-[6] r-[30]' : 'hover:stroke-[4]'}`}
                      >
                        <animate attributeName="r" values="22;28;22" dur="2s" repeatCount="indefinite" />
                      </circle>
                      <circle cx={`${issue.x}%`} cy={`${issue.y}%`} r="6" fill="#ef4444" />
                    </g>
                  ))}
                </svg>
              )}

              {isAnalyzing && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center z-50">
                  <div className="relative">
                    <div className="w-20 h-20 border-4 border-emerald-500/20 rounded-full animate-ping"></div>
                    <div className="absolute inset-0 border-t-4 border-emerald-500 rounded-full animate-spin"></div>
                  </div>
                  <div className="mt-8 text-center">
                    <p className="text-xl font-black text-white uppercase tracking-tighter">Scanner SST Ativo</p>
                    <p className="text-slate-400 text-sm animate-pulse uppercase tracking-[0.2em] mt-2">Cruzando dados com NRs...</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {fileData && !result && !isAnalyzing && (
            <div className="mt-8">
              <button 
                onClick={startAnalysis}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-10 py-5 rounded-2xl font-black uppercase tracking-widest shadow-2xl shadow-emerald-500/40 flex items-center gap-4 transition-all hover:-translate-y-1"
              >
                <Target size={22} />
                Auditar Riscos de Segurança
              </button>
            </div>
          )}
        </div>

        {result && (
          <aside className="w-full lg:w-[480px] bg-slate-900/50 border-l border-slate-800 flex flex-col h-full">
            <div className="p-8 border-b border-slate-800 bg-slate-900/80">
              <h2 className="text-xl font-black uppercase tracking-tight text-white mb-2">Checklist de Riscos</h2>
              
              <div className="grid grid-cols-3 gap-3 mt-6">
                <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700 text-center">
                  <div className="text-[9px] text-slate-500 font-bold uppercase mb-1">Score</div>
                  <div className={`text-xl font-black ${result.overallScore > 75 ? 'text-emerald-400' : 'text-red-400'}`}>{result.overallScore}%</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700 text-center">
                  <div className="text-[9px] text-slate-500 font-bold uppercase mb-1">Conformidade</div>
                  <div className="text-xl font-black text-emerald-400">{result.healthCheck.safetyCompliance}%</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700 text-center">
                  <div className="text-[9px] text-slate-500 font-bold uppercase mb-1">Prevenção</div>
                  <div className="text-xl font-black text-amber-400">{result.healthCheck.riskPrevention}%</div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              <section>
                <h4 className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] mb-4">
                  <Info size={14} /> Parecer Técnico
                </h4>
                <div className="relative p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl italic text-slate-300 text-sm leading-relaxed">
                  {result.summary}
                </div>
              </section>

              <section className="space-y-6">
                <h4 className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">
                  <AlertTriangle size={14} /> Irregularidades Detectadas
                </h4>
                
                {result.issues.map((issue, index) => (
                  <div 
                    key={issue.id}
                    onClick={() => setSelectedIssueId(issue.id)}
                    className={`group p-6 rounded-2xl border transition-all duration-500 cursor-pointer ${
                      selectedIssueId === issue.id 
                        ? 'bg-red-500/10 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.1)]' 
                        : 'bg-slate-800/30 border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex flex-col gap-1">
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded w-fit ${
                          issue.severity === 'high' ? 'bg-red-500 text-white' : 'bg-amber-500 text-black'
                        }`}>
                          {issue.severity === 'high' ? 'Crítico' : 'Moderado'}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-black tracking-widest">{issue.normReference}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-500">#{index + 1}</span>
                    </div>

                    <h5 className="font-bold text-lg text-white mb-2">{issue.title}</h5>
                    <p className="text-sm text-slate-400 mb-6 leading-relaxed">{issue.description}</p>
                    
                    <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-700 group-hover:border-emerald-500/30 transition-colors">
                      <div className="flex items-center gap-2 text-[10px] font-black uppercase text-emerald-400 mb-2">
                        <ArrowRight size={12} /> Ação de Bloqueio / EPI
                      </div>
                      <p className="text-xs text-slate-300 font-medium leading-relaxed">{issue.recommendation}</p>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          </aside>
        )}
      </main>
    </div>
  );
};

export default App;
