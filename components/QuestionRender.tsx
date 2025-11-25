import React, { useState, useEffect } from 'react';
import { GeneratedQuestion, QuestionType, CognitiveLevel } from '../types';
import { COGNITIVE_LEVELS_LABEL } from '../constants';
import { discussQuestionCritique } from '../services/geminiService';

interface Props {
  question: GeneratedQuestion;
  index?: number;
  primaryColor?: string;
  accentColor?: string;
  onRegenerate?: () => Promise<void>;
  onUpdate?: (updatedQuestion: GeneratedQuestion) => void;
  onDelete?: () => void;
}

export const QuestionRender: React.FC<Props> = ({ 
  question, 
  index,
  primaryColor = '#4c1d95', // Default purple-900
  accentColor = '#fbbf24',   // Default amber-400
  onRegenerate,
  onUpdate,
  onDelete
}) => {
  const [showResult, setShowResult] = useState(false);
  
  // Editing Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [editedQuestion, setEditedQuestion] = useState<GeneratedQuestion>(question);

  // User interaction state
  const [mcSelection, setMcSelection] = useState<number | null>(null);
  const [tfSelections, setTfSelections] = useState<(boolean | null)[]>([null, null, null, null]);
  const [saInput, setSaInput] = useState<string>('');

  // Regeneration Loading State
  const [isRegenerating, setIsRegenerating] = useState(false);

  // Feedback State
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackResponse, setFeedbackResponse] = useState<string | null>(null);
  const [isFeedbackLoading, setIsFeedbackLoading] = useState(false);

  // Reset states when question changes (but not when editing locally)
  useEffect(() => {
    if (!isEditing) {
        setShowResult(false);
        setMcSelection(null);
        setTfSelections([null, null, null, null]);
        setSaInput('');
        setEditedQuestion(question);
        // Ensure loading state is off when new data arrives
        setIsRegenerating(false);
        // Reset feedback
        setFeedbackText('');
        setFeedbackResponse(null);
        setIsFeedbackLoading(false);
    }
  }, [question, isEditing]);

  const handleTfSelect = (idx: number, value: boolean) => {
    if (showResult) return;
    const newSelections = [...tfSelections];
    newSelections[idx] = value;
    setTfSelections(newSelections);
  };

  const handleRegenerateClick = async () => {
    if (!onRegenerate || isRegenerating) return;
    
    setIsRegenerating(true);
    try {
        await onRegenerate();
    } catch (error) {
        console.error("Regeneration failed", error);
        setIsRegenerating(false);
    }
  };

  const handleFeedbackSubmit = async () => {
    if (!feedbackText.trim()) return;
    setIsFeedbackLoading(true);
    setFeedbackResponse(null);
    try {
      const response = await discussQuestionCritique(question, feedbackText);
      setFeedbackResponse(response);
    } catch (error) {
      setFeedbackResponse("Có lỗi xảy ra khi gửi phản biện. Vui lòng thử lại.");
    } finally {
      setIsFeedbackLoading(false);
    }
  };

  const saveEdits = () => {
    if (onUpdate) {
        onUpdate(editedQuestion);
    }
    setIsEditing(false);
  };

  const cancelEdits = () => {
    setEditedQuestion(question);
    setIsEditing(false);
  };

  const downloadWord = () => {
    const title = `Câu hỏi ${index || ''} - ${question.competencyCode}`;
    
    let contentHTML = `
      <h2 style="color: ${primaryColor};">${title}</h2>
      <p><strong>Chủ đề:</strong> ${question.stem}</p>
      <p><strong>Mức độ:</strong> ${COGNITIVE_LEVELS_LABEL[question.cognitiveLevel as CognitiveLevel] || question.cognitiveLevel}</p>
      <p><strong>Chỉ báo:</strong> ${question.competencyCode}</p>
      <hr/>
      <h3>Nội dung câu hỏi:</h3>
      <p>${question.stem}</p>
    `;

    if (question.imageUrl) {
        contentHTML += `<p style="text-align: center;"><img src="${question.imageUrl}" alt="Question Image" style="max-width: 100%; height: auto;" /></p>`;
    }

    if (question.type === QuestionType.MULTIPLE_CHOICE && question.options) {
      contentHTML += `<ul>`;
      question.options.forEach((opt, idx) => {
        contentHTML += `<li><strong>${String.fromCharCode(65 + idx)}.</strong> ${opt}</li>`;
      });
      contentHTML += `</ul>`;
    } else if (question.type === QuestionType.TRUE_FALSE && question.statements) {
      contentHTML += `<table border="1" cellpadding="5" cellspacing="0" style="border-collapse: collapse; width: 100%;">
        <thead><tr><th>Lệnh hỏi</th><th>Nội dung</th><th>Đáp án (Đúng/Sai)</th></tr></thead>
        <tbody>`;
      question.statements.forEach((stmt, idx) => {
        const isTrue = question.statementCorrectness?.[idx] ? "Đúng" : "Sai";
        contentHTML += `<tr>
          <td>${String.fromCharCode(97 + idx)}</td>
          <td>${stmt}</td>
          <td>${isTrue}</td>
        </tr>`;
      });
      contentHTML += `</tbody></table>`;
    } else if (question.type === QuestionType.SHORT_ANSWER) {
       contentHTML += `<p><strong>Trả lời:</strong> .................................</p>`;
    }

    contentHTML += `
      <hr/>
      <h3>Đáp án & Giải thích:</h3>
    `;

    if (question.type === QuestionType.MULTIPLE_CHOICE) {
       contentHTML += `<p><strong>Đáp án đúng:</strong> ${String.fromCharCode(65 + (question.correctOption || 0))}</p>`;
    } else if (question.type === QuestionType.SHORT_ANSWER) {
       contentHTML += `<p><strong>Đáp án đúng:</strong> ${question.shortAnswer}</p>`;
    }

    contentHTML += `<p><strong>Giải thích:</strong></p>
    <p>${question.explanation.replace(/\n/g, '<br>')}</p>
    `;
    
    if (question.designRationale) {
        contentHTML += `
        <p><strong>Phân tích ma trận & Thiết kế:</strong></p>
        <p><i>${question.designRationale.replace(/\n/g, '<br>')}</i></p>
        `;
    }

    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' "+
            "xmlns:w='urn:schemas-microsoft-com:office:word' "+
            "xmlns='http://www.w3.org/TR/REC-html40'>"+
            "<head><meta charset='utf-8'><title>Export HTML to Word Document with JavaScript</title></head><body>";
    const footer = "</body></html>";
    const sourceHTML = header+contentHTML+footer;

    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = `cau_hoi_${index || 'moi'}.doc`;
    fileDownload.click();
    document.body.removeChild(fileDownload);
  };

  const renderMultipleChoice = () => {
    if (isEditing) {
        return (
            <div className="space-y-3 mt-4">
                {editedQuestion.options?.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center font-bold text-purple-700 text-sm shrink-0">
                            {String.fromCharCode(65 + idx)}
                        </div>
                        <input 
                            type="text" 
                            value={opt}
                            onChange={(e) => {
                                const newOptions = [...(editedQuestion.options || [])];
                                newOptions[idx] = e.target.value;
                                setEditedQuestion({...editedQuestion, options: newOptions});
                            }}
                            className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-400 outline-none"
                        />
                        <input 
                            type="radio"
                            name="correctOption"
                            checked={editedQuestion.correctOption === idx}
                            onChange={() => setEditedQuestion({...editedQuestion, correctOption: idx})}
                            className="w-5 h-5 text-green-600 cursor-pointer"
                            title="Chọn đáp án đúng"
                        />
                    </div>
                ))}
            </div>
        );
    }

    return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
      {question.options?.map((opt, idx) => {
        const label = String.fromCharCode(65 + idx); // A, B, C, D
        let styleClass = "p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 flex gap-3 items-start h-full";
        let labelClass = "w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-colors";
        
        // Interaction State
        if (showResult) {
          if (idx === question.correctOption) {
            // Correct Answer
            styleClass = "p-4 border-green-500 bg-green-50/50 rounded-xl flex gap-3 items-start h-full ring-1 ring-green-500";
            labelClass = "w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center font-bold text-sm shrink-0";
          } else if (idx === mcSelection && idx !== question.correctOption) {
            // Wrong Selection
            styleClass = "p-4 border-red-300 bg-red-50 rounded-xl flex gap-3 items-start h-full";
            labelClass = "w-8 h-8 rounded-full bg-red-500 text-white flex items-center justify-center font-bold text-sm shrink-0";
          } else {
            // Unselected Option
            styleClass = "p-4 border-gray-100 bg-gray-50 opacity-50 rounded-xl flex gap-3 items-start h-full";
            labelClass = "w-8 h-8 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center font-bold text-sm shrink-0";
          }
        } else {
          // Active Selection State
          if (idx === mcSelection) {
             styleClass = "p-4 rounded-xl cursor-pointer transition-all duration-200 flex gap-3 items-start h-full bg-purple-50 border-2";
             labelClass = "w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 transition-colors text-white";
          } else {
             styleClass = "p-4 border-2 border-gray-100 hover:shadow-sm bg-white rounded-xl cursor-pointer transition-all duration-200 flex gap-3 items-start h-full";
             labelClass = "w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm shrink-0 transition-colors";
          }
        }

        return (
          <div 
            key={idx} 
            className={styleClass}
            style={{ 
                borderColor: (!showResult && idx === mcSelection) ? accentColor : undefined 
            }}
            onClick={() => !showResult && setMcSelection(idx)}
          >
            <div 
                className={labelClass}
                style={{ 
                    backgroundColor: (!showResult && idx === mcSelection) ? primaryColor : undefined 
                }}
            >
                {label}
            </div>
            <span className="text-gray-800 font-medium pt-1">{opt}</span>
          </div>
        );
      })}
    </div>
    );
  };

  const renderTrueFalse = () => {
    if (isEditing) {
        return (
            <div className="space-y-4 mt-4">
                {editedQuestion.statements?.map((stmt, idx) => (
                    <div key={idx} className="flex flex-col gap-2 p-3 border border-gray-200 rounded-lg bg-gray-50">
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-purple-700">{String.fromCharCode(97 + idx)}</span>
                            <textarea 
                                value={stmt}
                                onChange={(e) => {
                                    const newStmts = [...(editedQuestion.statements || [])];
                                    newStmts[idx] = e.target.value;
                                    setEditedQuestion({...editedQuestion, statements: newStmts});
                                }}
                                className="flex-1 p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-400 outline-none text-sm"
                                rows={2}
                            />
                        </div>
                        <div className="flex items-center gap-4 pl-6">
                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                                <input 
                                    type="radio"
                                    checked={editedQuestion.statementCorrectness?.[idx] === true}
                                    onChange={() => {
                                        const newCorr = [...(editedQuestion.statementCorrectness || [])];
                                        newCorr[idx] = true;
                                        setEditedQuestion({...editedQuestion, statementCorrectness: newCorr});
                                    }}
                                    className="text-green-600"
                                />
                                <span className="text-green-700 font-medium">Đúng</span>
                            </label>
                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                                <input 
                                    type="radio"
                                    checked={editedQuestion.statementCorrectness?.[idx] === false}
                                    onChange={() => {
                                        const newCorr = [...(editedQuestion.statementCorrectness || [])];
                                        newCorr[idx] = false;
                                        setEditedQuestion({...editedQuestion, statementCorrectness: newCorr});
                                    }}
                                    className="text-red-600"
                                />
                                <span className="text-red-700 font-medium">Sai</span>
                            </label>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
    <div className="space-y-3 mt-6">
      <div className="grid grid-cols-1 gap-3">
      {question.statements?.map((stmt, idx) => {
        const label = String.fromCharCode(97 + idx); // a, b, c, d
        const isTrue = question.statementCorrectness?.[idx];
        const userSelect = tfSelections[idx];
        const level = question.statementCognitiveLevels?.[idx];
        const code = question.statementCompetencyCodes?.[idx];
        const levelLabel = level ? (COGNITIVE_LEVELS_LABEL[level as CognitiveLevel] || level) : '';

        return (
          <div key={idx} className="group bg-white border border-gray-100 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              <div className="flex items-start gap-4 flex-1">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-100 to-purple-200 text-purple-800 flex items-center justify-center font-bold text-sm shrink-0 border border-purple-200">
                    {label}
                </div>
                <div className="flex-1">
                    <div className="text-gray-800 font-medium leading-relaxed">{stmt}</div>
                    
                    <div className="flex flex-wrap gap-2 mt-3">
                    {code && (
                        <span className="text-[10px] px-2 py-0.5 bg-blue-50 text-blue-600 border border-blue-100 rounded-full uppercase font-bold tracking-wide">
                        {code}
                        </span>
                    )}
                    {levelLabel && (
                        <span className="text-[10px] px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-100 rounded-full uppercase font-bold tracking-wide">
                        {levelLabel}
                        </span>
                    )}
                    </div>
                </div>
              </div>
              
              {/* Interaction Area for T/F */}
              <div className="shrink-0 flex items-center gap-2 mt-2 sm:mt-0">
                {showResult ? (
                    // Result View
                    <div className={`px-4 py-1.5 rounded-lg text-sm font-bold border-2 flex items-center gap-2 ${isTrue ? 'bg-green-50 border-green-500 text-green-700' : 'bg-gray-50 border-gray-300 text-gray-500'}`}>
                        {isTrue ? (
                            <>
                                <span>ĐÚNG</span>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                            </>
                        ) : (
                            <>
                                <span>SAI</span>
                                {userSelect === false && <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-600" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                            </>
                        )}
                    </div>
                ) : (
                    // Interaction View
                    <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-lg border border-gray-200">
                        <button
                            onClick={() => handleTfSelect(idx, true)}
                            className={`px-3 py-1 rounded text-xs font-bold transition-all ${userSelect === true ? 'bg-purple-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-200'}`}
                            style={{ backgroundColor: userSelect === true ? primaryColor : undefined }}
                        >
                            ĐÚNG
                        </button>
                        <button
                            onClick={() => handleTfSelect(idx, false)}
                            className={`px-3 py-1 rounded text-xs font-bold transition-all ${userSelect === false ? 'bg-purple-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-200'}`}
                            style={{ backgroundColor: userSelect === false ? primaryColor : undefined }}
                        >
                            SAI
                        </button>
                    </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
      </div>
    </div>
    );
  };

  const renderShortAnswer = () => {
    if (isEditing) {
        return (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <label className="block text-sm font-bold text-gray-700 mb-2">Đáp án đúng (tối đa 4 ký tự)</label>
                <input 
                    type="text"
                    value={editedQuestion.shortAnswer || ''}
                    onChange={(e) => setEditedQuestion({...editedQuestion, shortAnswer: e.target.value})}
                    className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-400 outline-none font-bold text-gray-800"
                    maxLength={4}
                />
            </div>
        )
    }

    return (
    <div className="mt-8 bg-gray-50 p-6 rounded-xl border border-gray-200">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <span className="font-bold text-gray-700 text-sm uppercase tracking-wide">Đáp án của bạn</span>
        <input
            type="text"
            value={saInput}
            onChange={(e) => !showResult && setSaInput(e.target.value)}
            disabled={showResult}
            className="w-full sm:w-48 p-3 border-2 border-gray-300 rounded-lg text-lg font-bold focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none disabled:bg-gray-100 disabled:text-gray-500 transition-all"
            placeholder="..."
            maxLength={4}
        />
      </div>
      {showResult && (
        <div className="mt-4 p-4 bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center gap-3 shadow-sm">
          <div className="w-8 h-8 rounded-full bg-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <div className="text-xs font-bold text-emerald-600 uppercase">Đáp án đúng</div>
            <div className="text-xl font-bold">{question.shortAnswer}</div>
          </div>
        </div>
      )}
    </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-purple-100/50 border-t-4 overflow-hidden mb-8 transition-all duration-500" style={{ borderColor: accentColor }}>
      <div className="p-6 sm:p-8">
        {/* Meta Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 text-white text-xs font-bold rounded-md shadow-sm" style={{ backgroundColor: primaryColor }}>
              {question.competencyCode}
            </span>
            <span className="px-3 py-1 text-white text-xs font-bold rounded-md shadow-sm" style={{ backgroundColor: accentColor }}>
              {COGNITIVE_LEVELS_LABEL[question.cognitiveLevel as CognitiveLevel] || question.cognitiveLevel}
            </span>
            <span className="px-3 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-md border border-gray-200">
                {question.type === QuestionType.MULTIPLE_CHOICE ? 'TRẮC NGHIỆM' : 
                question.type === QuestionType.TRUE_FALSE ? 'ĐÚNG / SAI' : 'TRẢ LỜI NGẮN'}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Edit Button */}
            {!isEditing && (
            <button
                onClick={() => setIsEditing(true)}
                className="px-3 py-1.5 bg-white border border-orange-200 text-orange-600 text-xs font-bold rounded-md shadow-sm hover:bg-orange-50 hover:border-orange-300 flex items-center gap-1.5 transition-colors"
                title="Chỉnh sửa câu hỏi"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
                Sửa
            </button>
            )}

            {/* Delete Button */}
            {onDelete && !isEditing && (
                <button
                    onClick={onDelete}
                    className="px-3 py-1.5 bg-white border border-red-200 text-red-600 text-xs font-bold rounded-md shadow-sm hover:bg-red-50 hover:border-red-300 flex items-center gap-1.5 transition-colors"
                    title="Xóa câu hỏi này"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    Xóa
                </button>
            )}

            {/* Regenerate Button */}
            {onRegenerate && !isEditing && (
                <button
                    onClick={handleRegenerateClick}
                    disabled={isRegenerating}
                    className="px-3 py-1.5 bg-white border border-blue-200 text-blue-600 text-xs font-bold rounded-md shadow-sm hover:bg-blue-50 hover:border-blue-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors min-w-[90px] justify-center"
                    title="Làm mới câu hỏi này"
                >
                    {isRegenerating ? (
                        <svg className="animate-spin h-4 w-4 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    ) : (
                        <>
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                            </svg>
                            Làm mới
                        </>
                    )}
                </button>
            )}

            {/* Download Button */}
            <button
                onClick={downloadWord}
                className="px-3 py-1.5 bg-white border border-purple-200 text-purple-700 text-xs font-bold rounded-md shadow-sm hover:bg-purple-50 hover:border-purple-300 flex items-center gap-1.5 transition-colors"
                title="Tải xuống định dạng Word"
                style={{ color: primaryColor, borderColor: `${primaryColor}30` }}
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                Word
            </button>

            {index !== undefined && (
                <div className="px-4 py-1 bg-gradient-to-r from-purple-100 to-purple-50 rounded-full border border-purple-200 text-purple-800 font-extrabold text-sm shadow-sm">
                Câu hỏi {index}
                </div>
            )}
          </div>
        </div>

        {/* Question Stem / Content */}
        {isEditing ? (
            <div className="mb-6 space-y-3">
                <label className="block text-xs font-bold text-gray-500 uppercase">Nội dung câu hỏi</label>
                <textarea 
                    value={editedQuestion.stem}
                    onChange={(e) => setEditedQuestion({...editedQuestion, stem: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-400 outline-none text-gray-900 min-h-[100px]"
                />
                <label className="block text-xs font-bold text-gray-500 uppercase mt-4">URL Hình ảnh (Tùy chọn)</label>
                <input 
                    type="text"
                    value={editedQuestion.imageUrl || ''}
                    onChange={(e) => setEditedQuestion({...editedQuestion, imageUrl: e.target.value})}
                    className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                    placeholder="https://example.com/image.png"
                />
            </div>
        ) : (
            <>
                <div className="text-lg sm:text-xl font-medium text-gray-900 mb-6 leading-relaxed">
                {question.stem}
                </div>

                {question.imageUrl && (
                    <div className="mb-6 flex justify-center">
                        <img 
                            src={question.imageUrl} 
                            alt="Hình ảnh minh họa" 
                            className="max-h-64 max-w-full rounded-lg shadow-md border border-gray-200 object-contain"
                            onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                            }}
                        />
                    </div>
                )}
            </>
        )}

        {/* Question Body */}
        <div className="mb-8">
          {question.type === QuestionType.MULTIPLE_CHOICE && renderMultipleChoice()}
          {question.type === QuestionType.TRUE_FALSE && renderTrueFalse()}
          {question.type === QuestionType.SHORT_ANSWER && renderShortAnswer()}
        </div>

        {/* Explanation - Editable */}
        {isEditing && (
            <div className="mb-6 space-y-3 border-t border-gray-200 pt-4">
                <label className="block text-xs font-bold text-gray-500 uppercase">Giải thích chi tiết</label>
                <textarea 
                    value={editedQuestion.explanation}
                    onChange={(e) => setEditedQuestion({...editedQuestion, explanation: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-400 outline-none text-gray-900 min-h-[100px]"
                />
                <label className="block text-xs font-bold text-gray-500 uppercase mt-2">Phân tích thiết kế</label>
                <textarea 
                    value={editedQuestion.designRationale || ''}
                    onChange={(e) => setEditedQuestion({...editedQuestion, designRationale: e.target.value})}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-400 outline-none text-gray-900 min-h-[80px]"
                />
                
                <div className="flex justify-end gap-3 mt-4">
                    <button 
                        onClick={cancelEdits}
                        className="px-4 py-2 rounded-lg bg-gray-100 text-gray-600 font-bold hover:bg-gray-200 transition-colors"
                    >
                        Hủy
                    </button>
                    <button 
                        onClick={saveEdits}
                        className="px-6 py-2 rounded-lg bg-purple-600 text-white font-bold hover:bg-purple-700 shadow-lg transition-all"
                        style={{ backgroundColor: primaryColor }}
                    >
                        Lưu thay đổi
                    </button>
                </div>
            </div>
        )}

        {/* Footer Actions (Only if not editing) */}
        {!isEditing && (
        <div className="flex justify-center pt-6 border-t border-gray-100">
          <button
            onClick={() => setShowResult(!showResult)}
            className="px-8 py-3 rounded-xl font-bold transition-all shadow-lg transform hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-2 text-white"
            style={{ backgroundColor: primaryColor, boxShadow: `0 4px 14px 0 ${primaryColor}50` }}
          >
            {showResult ? (
              <>
                <span>Ẩn đáp án</span>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </>
            ) : (
              <>
                <span>Xem đáp án & Giải thích</span>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
              </>
            )}
          </button>
        </div>
        )}

        {/* Explanation Panel */}
        {showResult && !isEditing && (
          <div className="mt-8 space-y-6 animate-in fade-in slide-in-from-top-4">
            
            {/* Answer Explanation */}
            <div className="bg-indigo-50/50 rounded-2xl border border-indigo-100 p-6">
              <div className="flex items-center gap-2 mb-4" style={{ color: primaryColor }}>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h4 className="font-bold text-lg">Giải thích chi tiết</h4>
              </div>
              <div className="prose prose-indigo prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-line">
                {question.explanation}
              </div>
            </div>

            {/* Design Rationale */}
            {question.designRationale && (
              <div className="bg-amber-50/50 rounded-2xl border border-amber-100 p-6">
                <div className="flex items-center gap-2 mb-4" style={{ color: '#92400e' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                  </svg>
                  <h4 className="font-bold text-lg">Phân tích ma trận & Thiết kế</h4>
                </div>
                <div className="prose prose-amber prose-sm max-w-none text-gray-800 leading-relaxed whitespace-pre-line italic border-l-4 border-amber-300 pl-4">
                  {question.designRationale}
                </div>
              </div>
            )}

            {/* Critique & Feedback Section (New) */}
            <div className="bg-gray-50 rounded-2xl border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-4 text-gray-700">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                <h4 className="font-bold text-lg">Góp ý & Phản biện</h4>
              </div>
              
              <div className="space-y-4">
                <textarea 
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Nhập ý kiến phản biện của bạn về câu hỏi này (ví dụ: cách diễn đạt, mức độ khó, tính chính xác...)"
                  className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-400 outline-none text-sm min-h-[80px]"
                />
                <button 
                  onClick={handleFeedbackSubmit}
                  disabled={isFeedbackLoading || !feedbackText.trim()}
                  className="px-5 py-2 bg-purple-600 text-white font-bold rounded-lg shadow-sm hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm flex items-center gap-2 transition-colors"
                  style={{ backgroundColor: primaryColor }}
                >
                  {isFeedbackLoading ? (
                    <>
                      <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Đang gửi...
                    </>
                  ) : (
                    "Gửi phản biện"
                  )}
                </button>

                {/* AI Response to Feedback */}
                {feedbackResponse && (
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-100 rounded-xl animate-in fade-in">
                    <div className="flex items-center gap-2 mb-2 text-blue-800 font-bold text-sm">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                      Phản hồi từ AI:
                    </div>
                    <div className="prose prose-blue prose-sm max-w-none text-gray-700 whitespace-pre-line">
                      {feedbackResponse}
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
};