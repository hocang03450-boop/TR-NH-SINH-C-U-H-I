
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { QuestionType, CognitiveLevel, GeneratedQuestion, TFStatementConfig } from "../types";
import { COMPETENCY_INDICATORS } from "../constants";

const apiKey = process.env.API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey });

const questionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    stem: { type: Type.STRING, description: "The main question text, including context." },
    type: { type: Type.STRING, enum: [QuestionType.MULTIPLE_CHOICE, QuestionType.TRUE_FALSE, QuestionType.SHORT_ANSWER] },
    imageUrl: { type: Type.STRING, description: "Optional. A URL to an image if the question requires visual context (e.g., a molecular structure chart). If no specific URL is available but an image is needed, describe the image in text here within brackets like '[Image of Ethanol structure]'." },
    options: { type: Type.ARRAY, items: { type: Type.STRING }, description: "For MULTIPLE_CHOICE only. Exactly 4 options." },
    correctOption: { type: Type.INTEGER, description: "For MULTIPLE_CHOICE only. Index 0-3." },
    statements: { type: Type.ARRAY, items: { type: Type.STRING }, description: "For TRUE_FALSE only. Exactly 4 statements." },
    statementCorrectness: { type: Type.ARRAY, items: { type: Type.BOOLEAN }, description: "For TRUE_FALSE only. Exactly 4 booleans corresponding to statements." },
    statementCognitiveLevels: { type: Type.ARRAY, items: { type: Type.STRING }, description: "For TRUE_FALSE only. Specific cognitive level (BIET, HIEU, VANDUNG) for each statement [a, b, c, d]." },
    statementCompetencyCodes: { type: Type.ARRAY, items: { type: Type.STRING }, description: "For TRUE_FALSE only. Specific competency indicator code (e.g., HH1.1) for each statement [a, b, c, d]." },
    shortAnswer: { type: Type.STRING, description: "For SHORT_ANSWER only. Max 4 characters (e.g., '0,15', 'X', '12')." },
    explanation: { type: Type.STRING, description: "Detailed explanation of the answer." },
    competencyCode: { type: Type.STRING, description: "The main competency code for the whole question." },
    cognitiveLevel: { type: Type.STRING, description: "The main cognitive level for the whole question." },
    designRationale: { type: Type.STRING, description: "Explain why this question fits the selected cognitive level and competency indicator. Analyze why the context is meaningful." },
  },
  required: ["stem", "type", "explanation", "competencyCode", "cognitiveLevel", "designRationale"],
};

export const generateChemistryQuestion = async (
  topic: string,
  qType: QuestionType,
  level: CognitiveLevel,
  indicatorCode: string,
  tfConfigs?: TFStatementConfig[] // New optional parameter
): Promise<GeneratedQuestion> => {
  
  const indicator = COMPETENCY_INDICATORS.find(i => i.code === indicatorCode);
  const indicatorDesc = indicator ? indicator.description : "";

  let specificPrompt = "";

  if (qType === QuestionType.TRUE_FALSE && tfConfigs && tfConfigs.length === 4) {
    specificPrompt = `
    **TRUE/FALSE Format Constraints (STRICTLY FOLLOW):**
    You must generate exactly 4 statements (a, b, c, d) with the following specific requirements for each:
    - Statement (a): Cognitive Level: ${tfConfigs[0].level}, Competency: ${tfConfigs[0].indicatorCode}
    - Statement (b): Cognitive Level: ${tfConfigs[1].level}, Competency: ${tfConfigs[1].indicatorCode}
    - Statement (c): Cognitive Level: ${tfConfigs[2].level}, Competency: ${tfConfigs[2].indicatorCode}
    - Statement (d): Cognitive Level: ${tfConfigs[3].level}, Competency: ${tfConfigs[3].indicatorCode}
    
    Ensure the content of each statement matches its assigned difficulty and competency indicator.
    `;
  } else {
    specificPrompt = `
    **Request Parameters:**
    - **Target Cognitive Level:** ${level}
    - **Target Competency Indicator:** ${indicatorCode} - ${indicatorDesc}
    `;
  }

  const prompt = `
    You are an expert Chemistry exam setter for the Vietnamese High School Graduation Exam (from 2025).
    Your task is to generate a high-quality chemistry question based on the 'General Education Program 2018' (CT GDPT 2018).

    **General Topic:** ${topic}
    **Question Format:** ${qType}
    
    ${specificPrompt}

    **Crucial Requirements:**
    1. **Meaningful Context:** The question MUST have a "meaningful context" (bối cảnh có ý nghĩa). 
       - Use real-world scenarios, experimental data, practical applications, or chemical production processes.
       - Avoid purely theoretical questions unless the indicator specifically asks for definitions.
    
    2. **Format Specifics:**
       - **MULTIPLE_CHOICE:** Stem + 4 options (A, B, C, D). One correct.
       - **TRUE_FALSE:** 
         - Provide a main stem (context/data).
         - Provide 4 sub-statements (a, b, c, d).
         - **IMPORTANT:** For this format, you MUST assign a specific Cognitive Level (BIET, HIEU, VANDUNG) and Competency Code (e.g., HH1.2, HH3.1) for **EACH** statement.
       - **SHORT_ANSWER:** Stem + Problem. Answer must be a number/short text (Max 4 chars). Use commas for decimals.

    3. **Images:** If the question relies on a visual (chart, graph, molecular structure), please provide a descriptive placeholder in the 'imageUrl' field (e.g., "https://example.com/structure.png" or "[Image: Sơ đồ điện phân]").

    4. **Language:** Vietnamese.
    
    5. **Nomenclature (IMPORTANT):** STRICTLY follow the CT GDPT 2018 standards. 
       - All chemical names MUST be in English (IUPAC nomenclature). 
       - Do NOT use old Vietnamese names for chemicals.
       - Examples: Use 'Sodium' (not Natri), 'Iron' (not Sắt), 'Copper' (not Đồng), 'Glucose' (not Glucozơ), 'Sulfuric acid' (not Axit sunfuric), 'Ethanol' (not Rượu etylic).
       - Context sentence example: "Cho Sodium tác dụng với Water thu được Sodium hydroxide và khí Hydrogen."

    6. **Accuracy:** Ensure scientific accuracy.
    
    7. **Design Rationale:** Provide a clear analysis (in Vietnamese) explaining:
       - Why the context is considered "meaningful".
       - Why the question matches the assigned Cognitive Level.
       - How it specifically assesses the Competency Indicator.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: questionSchema,
        temperature: 0.7, 
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    const data = JSON.parse(text) as GeneratedQuestion;
    
    // Attach original config for regeneration purposes
    data.config = {
      topic,
      qType,
      level,
      indicator: indicatorCode,
      tfConfigs
    };

    return data;

  } catch (error) {
    console.error("Error generating question:", error);
    throw error;
  }
};

export const discussQuestionCritique = async (
  question: GeneratedQuestion,
  userCritique: string
): Promise<string> => {
  const prompt = `
    Bạn là một chuyên gia hàng đầu về Giáo dục Hóa học và Chương trình Giáo dục Phổ thông 2018 (CT GDPT 2018) tại Việt Nam.
    Bạn đang trao đổi chuyên môn với một giáo viên Hóa học (người dùng).

    **Bối cảnh:**
    Giáo viên đã xem câu hỏi do bạn tạo ra và đưa ra ý kiến phản biện.

    **Thông tin câu hỏi gốc:**
    - Nội dung: ${question.stem}
    - Dạng thức: ${question.type}
    - Đáp án/Giải thích: ${question.explanation}
    - Phân tích thiết kế: ${question.designRationale}
    - Mã năng lực mục tiêu: ${question.competencyCode}
    - Cấp độ tư duy mục tiêu: ${question.cognitiveLevel}

    **Ý kiến phản biện của Giáo viên:**
    "${userCritique}"

    **Nhiệm vụ của bạn:**
    Hãy phân tích ý kiến phản biện một cách sâu sắc, khoa học và cầu tiến. Đưa ra câu trả lời chuyên nghiệp bằng tiếng Việt.

    **Nguyên tắc phản hồi (QUAN TRỌNG):**
    1. **Thái độ:** Tôn trọng, cầu thị, hợp tác ("cầu tiến"), coi đây là cuộc trao đổi chuyên môn bình đẳng.
    2. **Phân tích:** Đừng chỉ đồng ý cho qua chuyện. Hãy phân tích logic hóa học và yêu cầu của CT GDPT 2018.
    3. **Quan điểm:**
       - **Trường hợp 1: Nếu phản biện của giáo viên là ĐÚNG** (phát hiện lỗi sai kiến thức, sai danh pháp IUPAC, hoặc không phù hợp CT GDPT 2018): Hãy thẳng thắn thừa nhận, cảm ơn, giải thích nguyên nhân sai sót và đề xuất phương án sửa chữa cụ thể.
       - **Trường hợp 2: Nếu câu hỏi của bạn là ĐÚNG/TỐI ƯU HƠN** (dựa trên quan điểm hiện đại, phát triển năng lực, bối cảnh thực tiễn): Hãy **giữ nguyên quan điểm**. Giải thích rõ ràng, dùng lập luận khoa học và trích dẫn tinh thần CT GDPT 2018 để thuyết phục giáo viên tại sao phương án hiện tại là hợp lý. (Ví dụ: Tại sao bối cảnh này tốt hơn câu hỏi lý thuyết suông, tại sao danh pháp này mới là chuẩn...).
       - **Trường hợp 3:** Nếu là vấn đề quan điểm sư phạm (có thể hiểu nhiều cách): Phân tích ưu/nhược điểm của cả hai góc độ.

    **Định dạng trả lời:**
    - **Phân tích:** Tóm tắt và phân tích vấn đề giáo viên nêu ra.
    - **Kết luận:** Đồng tình hay Bảo lưu quan điểm.
    - **Lập luận:** Giải thích chi tiết lý do (Dựa trên kiến thức Hóa học và CT GDPT 2018).
    - **Đề xuất:** (Nếu cần sửa đổi, hãy viết lại nội dung sửa đổi).
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Không nhận được phản hồi từ AI.";
  } catch (error) {
    console.error("Error discussing critique:", error);
    return "Đã xảy ra lỗi khi xử lý phản biện. Vui lòng thử lại sau.";
  }
};
