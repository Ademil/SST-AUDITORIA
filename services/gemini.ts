
import { GoogleGenAI, Type } from "@google/genai";
import { AuditResult } from "../types";

export const analyzeUI = async (base64Data: string, mimeType: string): Promise<AuditResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const prompt = `Você é um Engenheiro de Segurança do Trabalho e Auditor de SST. 
  Sua tarefa é analisar a FOTO do ambiente de trabalho enviada e identificar riscos e faltas de conformidade.
  
  FOCO EXCLUSIVO EM NRs (Normas Regulamentadoras):
  - NR-1: Disposições Gerais e Gerenciamento de Riscos.
  - NR-6: Equipamentos de Proteção Individual (EPI).
  - NR-10: Segurança em Instalações e Serviços em Eletricidade.
  - NR-12: Segurança no Trabalho em Máquinas e Equipamentos.
  - NR-18: Segurança e Saúde no Trabalho na Indústria da Construção.
  - NR-35: Trabalho em Altura.

  CRITÉRIOS DE ANÁLISE VISUAL:
  1. Identifique trabalhadores sem EPI adequado, fiações irregulares, falta de proteção em máquinas, ausência de sinalização ou riscos de queda.
  2. Mapeie visualmente os riscos usando coordenadas (x, y em % da imagem).

  PARA CADA RISCO IDENTIFICADO:
  - Localização (x, y em % da imagem).
  - Título do Risco.
  - Qual NR e item específico está sendo violado.
  - Explique o perigo real (Acidente de trabalho, queda, choque, etc).
  - Sugira a medida preventiva imediata (Ação Corretiva).

  Retorne um JSON seguindo exatamente o schema fornecido.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: {
      parts: [
        { text: prompt },
        { inlineData: { mimeType: mimeType, data: base64Data.split(',')[1] } }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          overallScore: { type: Type.NUMBER },
          healthCheck: {
            type: Type.OBJECT,
            properties: {
              safetyCompliance: { type: Type.NUMBER },
              riskPrevention: { type: Type.NUMBER },
              visualStandards: { type: Type.NUMBER }
            },
            required: ["safetyCompliance", "riskPrevention", "visualStandards"]
          },
          issues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                recommendation: { type: Type.STRING },
                normReference: { type: Type.STRING },
                category: { type: Type.STRING },
                severity: { type: Type.STRING },
                x: { type: Type.NUMBER },
                y: { type: Type.NUMBER },
                width: { type: Type.NUMBER },
                height: { type: Type.NUMBER }
              },
              required: ["id", "title", "description", "recommendation", "normReference", "category", "severity", "x", "y", "width", "height"]
            }
          }
        },
        required: ["summary", "overallScore", "healthCheck", "issues"]
      }
    }
  });

  return JSON.parse(response.text);
};
