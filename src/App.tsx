import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { Loader2, Image as ImageIcon, MessageSquare, X, Send, Palette, Type as TypeIcon, LayoutTemplate, ChevronRight, Sparkles } from 'lucide-react';
import Markdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

interface BrandBible {
  palette: { hex: string; usage: string }[];
  fonts: { header: string; body: string; reasoning: string };
  logoPrompt: string;
  secondaryMarkPrompts: string[];
  primaryLogoUrl?: string;
  secondaryMarksUrls?: string[];
}

// --- API Key Screen ---
const ApiKeyScreen = ({ onKeySelected }: { onKeySelected: () => void }) => {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center shadow-2xl">
        <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-6">
          <ImageIcon className="w-8 h-8 text-zinc-400" />
        </div>
        <h1 className="text-2xl font-semibold text-white mb-4">API Key Required</h1>
        <p className="text-zinc-400 mb-8">
          This app uses Gemini 3 Pro Image Preview to generate high-quality brand assets. 
          Please select your API key to continue.
          <br /><br />
          <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-indigo-400 hover:underline">
            Billing documentation
          </a>
        </p>
        <button
          onClick={async () => {
            if (window.aistudio?.openSelectKey) {
              await window.aistudio.openSelectKey();
              onKeySelected();
            }
          }}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-4 rounded-xl transition-colors"
        >
          Select API Key
        </button>
      </div>
    </div>
  );
};

// --- Chatbot Component ---
const Chatbot = ({ mission }: { mission: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{role: 'user'|'model', text: string}[]>([
    { role: 'model', text: "Hi! I'm your brand assistant. Ask me anything about your new brand identity!" }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setIsTyping(true);

    try {
      if (!chatRef.current) {
        const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
        const ai = new GoogleGenAI({ apiKey });
        chatRef.current = ai.chats.create({
          model: "gemini-3.1-pro-preview",
          config: {
            systemInstruction: `You are a helpful brand identity assistant. You have just helped generate a brand bible for the user based on their mission: "${mission}". Answer any questions they have about their new brand identity, how to use the colors, fonts, or logos. Keep your answers concise and helpful.`,
          }
        });
      }

      const response = await chatRef.current.sendMessage({ message: userMsg });
      setMessages(prev => [...prev, { role: 'model', text: response.text }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error processing your request." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105 z-40"
      >
        <MessageSquare className="w-6 h-6" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 w-80 sm:w-96 h-[500px] bg-white border border-zinc-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50"
          >
            <div className="bg-indigo-600 p-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                <h3 className="font-medium">Brand Assistant</h3>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-zinc-50">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-br-sm' : 'bg-white border border-zinc-200 text-zinc-800 rounded-bl-sm shadow-sm'}`}>
                    <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-zinc-800 prose-pre:text-zinc-100">
                      <Markdown>
                        {msg.text}
                      </Markdown>
                    </div>
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white border border-zinc-200 p-3 rounded-2xl rounded-bl-sm shadow-sm flex gap-1">
                    <div className="w-2 h-2 bg-zinc-300 rounded-full animate-bounce" />
                    <div className="w-2 h-2 bg-zinc-300 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    <div className="w-2 h-2 bg-zinc-300 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-white border-t border-zinc-100">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask about your brand..."
                  className="flex-1 bg-zinc-100 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 rounded-xl px-4 py-2 outline-none transition-all"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isTyping}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white p-2 rounded-xl transition-colors"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

// --- Main App ---
export default function App() {
  const [hasKey, setHasKey] = useState(false);
  const [checkingKey, setCheckingKey] = useState(true);
  
  const [mission, setMission] = useState('');
  const [imageSize, setImageSize] = useState('1K');
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [brandBible, setBrandBible] = useState<BrandBible | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasKey(selected);
      } else {
        setHasKey(true);
      }
      setCheckingKey(false);
    };
    checkKey();
  }, []);

  const generateImage = async (prompt: string, size: string) => {
    const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: size
        }
      }
    });
    
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  };

  const handleGenerate = async () => {
    if (!mission.trim()) return;
    setIsGenerating(true);
    setBrandBible(null);
    
    try {
      setLoadingStep('Analyzing mission & generating brand strategy...');
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
      const ai = new GoogleGenAI({ apiKey });
      
      const textResponse = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: `Based on the following company mission, generate a brand identity.
Mission: ${mission}

Return a JSON object with the following structure:
{
  "palette": [
    { "hex": "#RRGGBB", "usage": "Primary brand color, use for..." }
  ],
  "fonts": {
    "header": "Font Name",
    "body": "Font Name",
    "reasoning": "Why these fonts were chosen..."
  },
  "logoPrompt": "A detailed prompt for an AI image generator to create a primary logo for this brand. The logo should be clean, modern, and scalable. Do not include text in the logo.",
  "secondaryMarkPrompts": [
    "A detailed prompt for a secondary logo mark or icon...",
    "Another detailed prompt for a secondary logo mark or icon..."
  ]
}
Ensure the palette has exactly 5 colors.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              palette: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    hex: { type: Type.STRING },
                    usage: { type: Type.STRING }
                  },
                  required: ["hex", "usage"]
                }
              },
              fonts: {
                type: Type.OBJECT,
                properties: {
                  header: { type: Type.STRING },
                  body: { type: Type.STRING },
                  reasoning: { type: Type.STRING }
                },
                required: ["header", "body", "reasoning"]
              },
              logoPrompt: { type: Type.STRING },
              secondaryMarkPrompts: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["palette", "fonts", "logoPrompt", "secondaryMarkPrompts"]
          }
        }
      });

      const bibleData = JSON.parse(textResponse.text || '{}') as BrandBible;
      
      // Dynamically load fonts
      if (bibleData.fonts) {
        const link = document.createElement('link');
        link.href = `https://fonts.googleapis.com/css2?family=${bibleData.fonts.header.replace(/ /g, '+')}:wght@400;500;600;700&family=${bibleData.fonts.body.replace(/ /g, '+')}:wght@400;500;600&display=swap`;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
      }

      setLoadingStep('Designing primary logo...');
      const primaryLogoUrl = await generateImage(bibleData.logoPrompt, imageSize);
      
      setLoadingStep('Crafting secondary marks...');
      const secondaryMarksUrls = [];
      for (const prompt of bibleData.secondaryMarkPrompts.slice(0, 2)) {
        const url = await generateImage(prompt, imageSize);
        if (url) secondaryMarksUrls.push(url);
      }

      setBrandBible({
        ...bibleData,
        primaryLogoUrl: primaryLogoUrl || undefined,
        secondaryMarksUrls
      });
      
    } catch (error) {
      console.error("Generation error:", error);
      alert("An error occurred while generating the brand bible. Please try again.");
    } finally {
      setIsGenerating(false);
      setLoadingStep('');
    }
  };

  if (checkingKey) {
    return <div className="min-h-screen bg-zinc-50 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>;
  }

  if (!hasKey) {
    return <ApiKeyScreen onKeySelected={() => setHasKey(true)} />;
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-indigo-200">
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-semibold text-lg tracking-tight">Brand Bible Generator</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {!brandBible && !isGenerating ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto bg-white rounded-3xl shadow-xl shadow-zinc-200/50 overflow-hidden border border-zinc-100"
          >
            <div className="p-8 sm:p-12">
              <h2 className="text-3xl font-bold tracking-tight mb-2">Define your mission</h2>
              <p className="text-zinc-500 mb-8">Describe what your company does, your target audience, and the feeling you want to convey. We'll handle the rest.</p>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-2">Company Mission & Vision</label>
                  <textarea
                    value={mission}
                    onChange={(e) => setMission(e.target.value)}
                    placeholder="e.g., We are a sustainable coffee roaster focused on fair trade practices and bringing the vibrant energy of South America to morning routines..."
                    className="w-full h-40 bg-zinc-50 border border-zinc-200 rounded-2xl p-4 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-zinc-700 mb-2">Logo Resolution</label>
                  <div className="grid grid-cols-3 gap-3">
                    {['1K', '2K', '4K'].map((size) => (
                      <button
                        key={size}
                        onClick={() => setImageSize(size)}
                        className={`py-3 rounded-xl border font-medium transition-all ${imageSize === size ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'}`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleGenerate}
                  disabled={!mission.trim()}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-medium py-4 rounded-2xl flex items-center justify-center gap-2 transition-all"
                >
                  Generate Brand Identity
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        ) : isGenerating ? (
          <div className="max-w-md mx-auto mt-20 text-center">
            <div className="w-24 h-24 bg-white rounded-3xl shadow-xl shadow-zinc-200/50 flex items-center justify-center mx-auto mb-8 relative">
              <div className="absolute inset-0 border-4 border-indigo-100 rounded-3xl"></div>
              <div className="absolute inset-0 border-4 border-indigo-600 rounded-3xl border-t-transparent animate-spin"></div>
              <Sparkles className="w-8 h-8 text-indigo-600 animate-pulse" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Crafting your brand</h3>
            <p className="text-zinc-500 animate-pulse">{loadingStep}</p>
          </div>
        ) : brandBible ? (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-12 pb-24"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-4xl font-bold tracking-tight mb-2">Your Brand Bible</h2>
                <p className="text-zinc-500 max-w-2xl">A comprehensive guide to your new visual identity, generated from your mission.</p>
              </div>
              <button 
                onClick={() => setBrandBible(null)}
                className="px-4 py-2 bg-white border border-zinc-200 rounded-xl text-sm font-medium hover:bg-zinc-50 transition-colors"
              >
                Start Over
              </button>
            </div>

            {/* Logos Section */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-zinc-100">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600"><LayoutTemplate className="w-6 h-6" /></div>
                <h3 className="text-2xl font-semibold">Logomarks</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-4">
                  <h4 className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Primary Logo</h4>
                  <div className="aspect-video bg-zinc-50 rounded-2xl border border-zinc-100 overflow-hidden flex items-center justify-center relative group">
                    {brandBible.primaryLogoUrl ? (
                      <img src={brandBible.primaryLogoUrl} alt="Primary Logo" className="w-full h-full object-contain p-8" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="text-zinc-400 flex flex-col items-center"><ImageIcon className="w-8 h-8 mb-2" /><span>Failed to generate</span></div>
                    )}
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Secondary Marks</h4>
                  <div className="grid grid-rows-2 gap-4 h-[calc(100%-2rem)]">
                    {brandBible.secondaryMarksUrls?.map((url, i) => (
                      <div key={i} className="bg-zinc-50 rounded-2xl border border-zinc-100 overflow-hidden flex items-center justify-center">
                        <img src={url} alt={`Secondary Mark ${i+1}`} className="w-full h-full object-contain p-4" referrerPolicy="no-referrer" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Color Palette */}
              <section className="bg-white rounded-3xl p-8 shadow-sm border border-zinc-100">
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><Palette className="w-6 h-6" /></div>
                  <h3 className="text-2xl font-semibold">Color Palette</h3>
                </div>
                
                <div className="space-y-6">
                  {brandBible.palette.map((color, i) => (
                    <div key={i} className="flex items-center gap-6 group">
                      <div 
                        className="w-20 h-20 rounded-2xl shadow-inner flex-shrink-0 border border-black/5"
                        style={{ backgroundColor: color.hex }}
                      />
                      <div>
                        <div className="font-mono text-lg font-medium mb-1">{color.hex.toUpperCase()}</div>
                        <p className="text-zinc-500 text-sm leading-relaxed">{color.usage}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Typography */}
              <section className="bg-white rounded-3xl p-8 shadow-sm border border-zinc-100">
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-2 bg-amber-50 rounded-lg text-amber-600"><TypeIcon className="w-6 h-6" /></div>
                  <h3 className="text-2xl font-semibold">Typography</h3>
                </div>
                
                <div className="space-y-8">
                  <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-100">
                    <h4 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-4">Header Font</h4>
                    <div className="text-4xl font-bold mb-2" style={{ fontFamily: `"${brandBible.fonts.header}", sans-serif` }}>
                      {brandBible.fonts.header}
                    </div>
                    <div className="text-3xl font-medium text-zinc-400" style={{ fontFamily: `"${brandBible.fonts.header}", sans-serif` }}>
                      Aa Bb Cc Dd Ee Ff Gg
                    </div>
                  </div>

                  <div className="p-6 bg-zinc-50 rounded-2xl border border-zinc-100">
                    <h4 className="text-sm font-medium text-zinc-500 uppercase tracking-wider mb-4">Body Font</h4>
                    <div className="text-2xl mb-2" style={{ fontFamily: `"${brandBible.fonts.body}", sans-serif` }}>
                      {brandBible.fonts.body}
                    </div>
                    <div className="text-lg text-zinc-500 leading-relaxed" style={{ fontFamily: `"${brandBible.fonts.body}", sans-serif` }}>
                      The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Why this pairing?</h4>
                    <p className="text-zinc-600 leading-relaxed">{brandBible.fonts.reasoning}</p>
                  </div>
                </div>
              </section>
            </div>
          </motion.div>
        ) : null}
      </main>

      {brandBible && <Chatbot mission={mission} />}
    </div>
  );
}
