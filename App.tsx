
import React, { useState, useEffect } from 'react';
import { QuestionType, CognitiveLevel, GeneratedQuestion, TFStatementConfig } from './types';
import { COMPETENCY_INDICATORS, QUESTION_TYPES_LABEL, COGNITIVE_LEVELS_LABEL } from './constants';
import { generateChemistryQuestion } from './services/geminiService';
import { QuestionRender } from './components/QuestionRender';

const App: React.FC = () => {
  // Form State
  const [topic, setTopic] = useState<string>('');
  const [qType, setQType] = useState<QuestionType>(QuestionType.MULTIPLE_CHOICE);
  const [questionCount, setQuestionCount] = useState<number>(1);
  
  // Avatar State
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  
  // General Settings (for Multiple Choice & Short Answer)
  const [level, setLevel] = useState<CognitiveLevel>(CognitiveLevel.KNOW);
  const [indicator, setIndicator] = useState<string>(COMPETENCY_INDICATORS[0].code);

  // Specific Settings (for True/False)
  const [tfConfigs, setTfConfigs] = useState<TFStatementConfig[]>([
    { level: CognitiveLevel.KNOW, indicatorCode: 'HH1.1' },
    { level: CognitiveLevel.KNOW, indicatorCode: 'HH1.2' },
    { level: CognitiveLevel.UNDERSTAND, indicatorCode: 'HH1.4' },
    { level: CognitiveLevel.APPLY, indicatorCode: 'HH3.1' },
  ]);
  
  // Generation State
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedQuestions, setGeneratedQuestions] = useState<GeneratedQuestion[]>([]);

  // Load avatar from localStorage on mount
  useEffect(() => {
    const savedAvatar = localStorage.getItem('user_avatar');
    if (savedAvatar) {
      setAvatarUrl(savedAvatar);
    }
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setGeneratedQuestions([]); // Clear previous results immediately
    
    try {
      // Create an array of promises to generate multiple questions
      const promises = Array.from({ length: questionCount }).map(() => 
        generateChemistryQuestion(
          topic, 
          qType, 
          level, 
          indicator,
          qType === QuestionType.TRUE_FALSE ? tfConfigs : undefined
        )
      );

      const results = await Promise.all(promises);
      setGeneratedQuestions(results);
    } catch (e) {
      setError("Không thể tạo câu hỏi. Vui lòng thử lại hoặc kiểm tra API Key.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateQuestion = async (index: number) => {
    const originalQuestion = generatedQuestions[index];
    if (!originalQuestion.config) return;

    try {
        // Note: We are not blocking the UI completely, but replacing one item
        const newQuestion = await generateChemistryQuestion(
            originalQuestion.config.topic,
            originalQuestion.config.qType,
            originalQuestion.config.level,
            originalQuestion.config.indicator,
            originalQuestion.config.tfConfigs
        );

        setGeneratedQuestions(prev => {
            const newQ = [...prev];
            newQ[index] = newQuestion;
            return newQ;
        });
    } catch (e) {
        console.error("Failed to regenerate question at index " + index);
        alert("Không thể làm mới câu hỏi. Vui lòng thử lại.");
    }
  };

  const handleUpdateQuestion = (index: number, updatedQuestion: GeneratedQuestion) => {
    const newQuestions = [...generatedQuestions];
    newQuestions[index] = updatedQuestion;
    setGeneratedQuestions(newQuestions);
  };

  const handleDeleteQuestion = (index: number) => {
    setGeneratedQuestions(prev => prev.filter((_, i) => i !== index));
  };

  const updateTfConfig = (index: number, field: keyof TFStatementConfig, value: any) => {
    const newConfigs = [...tfConfigs];
    newConfigs[index] = { ...newConfigs[index], [field]: value };
    setTfConfigs(newConfigs);
  };

  const handleIncrement = () => {
    if (questionCount < 10) setQuestionCount(prev => prev + 1);
  };

  const handleDecrement = () => {
    if (questionCount > 1) setQuestionCount(prev => prev - 1);
  };

  const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Limit file size to ~2MB to avoid localStorage limits
      if (file.size > 2 * 1024 * 1024) {
        alert("Vui lòng chọn ảnh có kích thước nhỏ hơn 2MB.");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setAvatarUrl(base64String);
        try {
          localStorage.setItem('user_avatar', base64String);
        } catch (e) {
          console.error("Cannot save avatar to localStorage", e);
          alert("Không thể lưu ảnh do bộ nhớ trình duyệt đã đầy.");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Common style for attractive inputs
  const inputStyle = "w-full p-3 border-2 border-purple-100 rounded-xl bg-white text-purple-900 placeholder-purple-300 focus:border-amber-400 focus:ring-4 focus:ring-amber-100 transition-all duration-300 outline-none text-sm font-medium shadow-sm hover:border-purple-300 appearance-none cursor-pointer";
  const labelStyle = "block text-sm font-bold text-purple-800 mb-2 group-focus-within:text-amber-600 transition-colors flex items-center gap-2";

  return (
    <div className="min-h-screen font-sans pb-12 bg-[#f8f7fa]">
      {/* Header - Deep Purple with Gold Accents */}
      <header className="bg-gradient-to-r from-purple-900 via-indigo-900 to-purple-900 shadow-lg sticky top-0 z-10 border-b border-amber-500/30 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            
            {/* Left: Logo + Title */}
            <div className="flex items-center gap-3 self-start md:self-center md:w-1/3">
              {/* Logo Icon */}
              <div className="w-12 h-12 bg-gradient-to-br from-amber-300 to-amber-500 rounded-xl shadow-lg shadow-amber-500/20 flex items-center justify-center transform rotate-3 hover:rotate-0 transition-transform duration-300 shrink-0">
                <span className="text-purple-900 font-extrabold text-2xl">V</span>
              </div>
              
              <div className="flex flex-col">
                <h1 className="text-2xl font-bold text-white tracking-tight leading-tight">
                  VN <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-200">ChemGen</span>
                </h1>
              </div>
            </div>

            {/* Center: Author Name + Avatar Upload */}
            <div className="flex flex-col items-center justify-center md:w-1/3 gap-3 order-last md:order-none w-full">
               <span className="text-white font-extrabold text-xl md:text-2xl tracking-wide drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)] text-center">
                 Thầy Hồ Cang - THPT Chu Văn An
               </span>
               
               {/* Avatar Circle */}
               <label className="relative group cursor-pointer" title="Nhấn để tải ảnh đại diện (Tự động lưu)">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleAvatarUpload} 
                    className="hidden" 
                  />
                  <div className="w-20 h-20 rounded-full border-4 border-white/30 shadow-xl overflow-hidden bg-white/10 backdrop-blur-md flex items-center justify-center transition-all duration-300 hover:border-amber-400 hover:scale-105 group-hover:shadow-amber-500/20">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white/60 group-hover:text-amber-200 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    )}
                    
                    {/* Hover Overlay Icon */}
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-full">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                    </div>
                  </div>
               </label>
            </div>
            
            {/* Right: Badge */}
            <div className="flex md:justify-end md:w-1/3 w-full justify-center md:self-center">
              <div className="px-4 py-1.5 rounded-full bg-purple-800/50 border border-purple-700/50 text-purple-200 text-xs font-medium backdrop-blur-sm whitespace-nowrap">
                Chương trình GDPT 2018
              </div>
            </div>

          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Sidebar / Controls */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-xl shadow-purple-100 border border-purple-50 relative overflow-hidden">
              {/* Decorative background blob */}
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-amber-100 rounded-full blur-3xl opacity-50 pointer-events-none"></div>
              
              <h2 className="text-xl font-bold text-purple-900 mb-6 flex items-center gap-2 relative z-10">
                <span className="p-1.5 bg-purple-100 rounded-lg text-purple-700">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                </span>
                Thiết lập câu hỏi
              </h2>
              
              <div className="space-y-5 relative z-10">
                {/* Topic Input - Customized Yellow Background */}
                <div className="group">
                  <label className="block text-sm font-bold text-gray-700 mb-1.5 group-focus-within:text-purple-700 transition-colors flex items-center gap-2">
                    <span className="w-1.5 h-4 bg-amber-400 rounded-full"></span>
                    Chủ đề cụ thể
                  </label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="VD: Sulfuric acid, Pin điện hóa..."
                    className="w-full p-3 border-2 border-amber-300 rounded-xl bg-amber-100 text-purple-900 font-bold placeholder-purple-400 focus:border-purple-600 focus:bg-white focus:ring-4 focus:ring-purple-100 transition-all duration-300 outline-none text-sm shadow-sm cursor-text hover:border-amber-400"
                  />
                </div>

                {/* Question Count Input */}
                <div className="group">
                  <label className={labelStyle}>
                    <span className="w-1.5 h-4 bg-green-400 rounded-full"></span>
                    Số lượng câu hỏi
                  </label>
                  <div className="flex items-center w-full p-1 border-2 border-purple-100 rounded-xl bg-white focus-within:border-amber-400 focus-within:ring-4 focus-within:ring-amber-100 transition-all gap-1">
                    <button 
                      onClick={handleDecrement}
                      className="p-3 bg-rose-100 text-rose-600 hover:bg-rose-200 disabled:bg-gray-100 disabled:text-gray-400 rounded-lg transition-all shadow-sm"
                      disabled={questionCount <= 1}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                      </svg>
                    </button>
                    <div className="flex-1 text-center font-bold text-purple-900 text-lg">
                      {questionCount}
                    </div>
                    <button 
                      onClick={handleIncrement}
                      className="p-3 bg-emerald-100 text-emerald-600 hover:bg-emerald-200 disabled:bg-gray-100 disabled:text-gray-400 rounded-lg transition-all shadow-sm"
                      disabled={questionCount >= 10}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Question Type */}
                <div className="group">
                  <label className={labelStyle}>
                    <span className="w-1.5 h-4 bg-purple-400 rounded-full"></span>
                    Dạng thức câu hỏi
                  </label>
                  <div className="relative">
                    <select
                      value={qType}
                      onChange={(e) => setQType(e.target.value as QuestionType)}
                      className={inputStyle}
                    >
                      {Object.entries(QUESTION_TYPES_LABEL).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-purple-400">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                    </div>
                  </div>
                </div>

                {/* Conditional Rendering based on Question Type */}
                {qType === QuestionType.TRUE_FALSE ? (
                  <div className="mt-6 pt-4 border-t border-dashed border-purple-200">
                    <div className="text-sm font-bold text-purple-800 mb-3 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      Cấu hình 4 lệnh hỏi (a,b,c,d)
                    </div>
                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1 custom-scrollbar">
                      {tfConfigs.map((cfg, idx) => (
                        <div key={idx} className="p-3 bg-white rounded-lg border border-purple-100 shadow-sm hover:border-purple-300 transition-colors">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xs border border-amber-200">
                              {String.fromCharCode(97 + idx)}
                            </span>
                            <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Lệnh hỏi</span>
                          </div>
                          
                          <div className="grid grid-cols-1 gap-2">
                            <select
                              value={cfg.level}
                              onChange={(e) => updateTfConfig(idx, 'level', e.target.value)}
                              className="w-full p-2 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:border-purple-400 focus:bg-white outline-none"
                            >
                              {Object.entries(COGNITIVE_LEVELS_LABEL).map(([key, label]) => (
                                <option key={key} value={key}>{label}</option>
                              ))}
                            </select>
                            
                            <select
                              value={cfg.indicatorCode}
                              onChange={(e) => updateTfConfig(idx, 'indicatorCode', e.target.value)}
                              className="w-full p-2 border border-gray-200 rounded-lg text-xs bg-gray-50 focus:border-purple-400 focus:bg-white outline-none truncate"
                            >
                              {COMPETENCY_INDICATORS.map((ind) => (
                                <option key={ind.code} value={ind.code}>
                                  {ind.code} - {ind.description.substring(0, 30)}...
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Standard Cognitive Level */}
                    <div className="group">
                      <label className={labelStyle}>
                        <span className="w-1.5 h-4 bg-indigo-400 rounded-full"></span>
                        Cấp độ tư duy
                      </label>
                      <div className="relative">
                        <select
                          value={level}
                          onChange={(e) => setLevel(e.target.value as CognitiveLevel)}
                          className={inputStyle}
                        >
                          {Object.entries(COGNITIVE_LEVELS_LABEL).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                          ))}
                        </select>
                        <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-purple-400">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                        </div>
                      </div>
                    </div>

                    {/* Standard Competency Indicator */}
                    <div className="group">
                      <label className={labelStyle}>
                        <span className="w-1.5 h-4 bg-pink-400 rounded-full"></span>
                        Mã chỉ báo năng lực
                      </label>
                      <div className="relative">
                        <select
                          value={indicator}
                          onChange={(e) => setIndicator(e.target.value)}
                          className={inputStyle}
                        >
                          {COMPETENCY_INDICATORS.map((ind) => (
                            <option key={ind.code} value={ind.code}>
                              {ind.code} - {ind.description.substring(0, 40)}...
                            </option>
                          ))}
                        </select>
                        <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-purple-400">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                        </div>
                      </div>
                      <div className="mt-2 px-3 py-2 bg-purple-50 rounded-lg border border-purple-100">
                        <p className="text-xs text-purple-800 italic">
                          {COMPETENCY_INDICATORS.find(i => i.code === indicator)?.description}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="w-full mt-6 py-3.5 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-white font-bold rounded-xl shadow-lg shadow-amber-500/30 hover:shadow-amber-500/50 hover:from-amber-500 hover:to-orange-600 focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 disabled:opacity-70 disabled:cursor-not-allowed transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span className="text-purple-50">Đang xử lý ({generatedQuestions.length}/{questionCount})...</span>
                    </>
                  ) : (
                    <>
                      Tạo {questionCount} câu hỏi ngay
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                      </svg>
                    </>
                  )}
                </button>
              </div>
            </div>
            
            {/* Helper Info */}
            <div className="bg-purple-50/50 p-5 rounded-xl border border-purple-100 text-sm text-purple-900/80 shadow-sm">
              <h3 className="font-bold mb-2 text-purple-900 flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                Lưu ý
              </h3>
              <ul className="list-none space-y-2 pl-1">
                <li className="flex items-start gap-2">
                  <span className="w-1 h-1 rounded-full bg-purple-400 mt-1.5 shrink-0"></span>
                  <span>Chọn <strong>Dạng thức</strong> phù hợp với định dạng đề thi 2025.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1 h-1 rounded-full bg-purple-400 mt-1.5 shrink-0"></span>
                  <span>Câu hỏi <strong>Đúng/Sai</strong> yêu cầu cấu hình chi tiết cho 4 ý.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1 h-1 rounded-full bg-purple-400 mt-1.5 shrink-0"></span>
                  <span>Cung cấp <strong>Chủ đề</strong> cụ thể để AI tạo nội dung chính xác nhất.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Result Area */}
          <div className="lg:col-span-8">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-4 rounded-xl mb-6 flex items-center gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}

            {generatedQuestions.length === 0 && !loading && !error && (
              <div className="h-[500px] flex flex-col items-center justify-center border-2 border-dashed border-purple-200 rounded-2xl bg-white/60 text-purple-300">
                <div className="w-24 h-24 bg-purple-50 rounded-full flex items-center justify-center mb-4 shadow-inner">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-purple-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                  </svg>
                </div>
                <p className="text-xl font-semibold text-purple-900/40">Sẵn sàng tạo câu hỏi</p>
                <p className="text-sm mt-2 text-purple-900/30">Vui lòng cấu hình và nhấn nút tạo</p>
              </div>
            )}

            {loading && (
              <div className="h-[500px] flex flex-col items-center justify-center border border-purple-100 rounded-2xl bg-white shadow-sm">
                <div className="relative">
                  <div className="w-20 h-20 border-4 border-purple-100 border-t-amber-400 rounded-full animate-spin mb-6"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl">🧪</span>
                  </div>
                </div>
                <p className="text-purple-800 font-medium animate-pulse text-lg">Thầy Hồ Cang đang phân tích dữ liệu & tạo câu hỏi...</p>
                <p className="text-purple-400 text-sm mt-2">Vui lòng đợi trong giây lát</p>
              </div>
            )}

            <div className="space-y-8">
              {generatedQuestions.map((question, index) => (
                <div key={index} className="animate-in fade-in duration-500 slide-in-from-bottom-4">
                  <QuestionRender 
                    question={question} 
                    index={index + 1} 
                    onRegenerate={() => handleRegenerateQuestion(index)}
                    onUpdate={(updatedQ) => handleUpdateQuestion(index, updatedQ)}
                    onDelete={() => handleDeleteQuestion(index)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
