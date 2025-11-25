import { CompetencyIndicator, QuestionType, CognitiveLevel } from './types';

export const COMPETENCY_INDICATORS: CompetencyIndicator[] = [
  // HH1: Nhận thức hóa học
  { code: 'HH1.1', component: 'HH1', description: 'Nhận biết và nêu được tên các đối tượng, sự kiện, khái niệm hoặc quá trình hoá học.' },
  { code: 'HH1.2', component: 'HH1', description: 'Trình bày được các sự kiện, đặc điểm, vai trò của các đối tượng, khái niệm hoặc quá trình hoá học.' },
  { code: 'HH1.3', component: 'HH1', description: 'Mô tả được đối tượng bằng các hình thức nói, viết, công thức, sơ đồ, biểu đồ, bảng.' },
  { code: 'HH1.4', component: 'HH1', description: 'So sánh, phân loại, lựa chọn được các đối tượng, khái niệm hoặc quá trình hoá học theo các tiêu chí khác nhau.' },
  { code: 'HH1.5', component: 'HH1', description: 'Phân tích được các khía cạnh của các đối tượng, khái niệm hoặc quá trình hoá học theo logic nhất định.' },
  { code: 'HH1.6', component: 'HH1', description: 'Giải thích và lập luận được về mối quan hệ giữa các đối tượng, khái niệm hoặc quá trình hoá học (cấu tạo - tính chất, nguyên nhân - kết quả,...).' },
  { code: 'HH1.7', component: 'HH1', description: 'Tìm được từ khoá, sử dụng được thuật ngữ khoa học, kết nối được thông tin theo logic có ý nghĩa.' },
  { code: 'HH1.8', component: 'HH1', description: 'Thảo luận, đưa ra được những nhận định phê phán có liên quan đến chủ đề.' },

  // HH2: Tìm hiểu thế giới tự nhiên dưới góc độ hóa học
  { code: 'HH2.1', component: 'HH2', description: 'Đề xuất vấn đề: nhận ra và đặt được câu hỏi liên quan đến vấn đề; phân tích được bối cảnh.' },
  { code: 'HH2.2', component: 'HH2', description: 'Đưa ra phán đoán và xây dựng giả thuyết: phân tích được vấn đề để nêu được phán đoán.' },
  { code: 'HH2.3', component: 'HH2', description: 'Lập kế hoạch thực hiện: xây dựng được khung logic, lựa chọn phương pháp, lập kế hoạch.' },
  { code: 'HH2.4', component: 'HH2', description: 'Thực hiện kế hoạch: thu thập sự kiện, chứng cứ; phân tích dữ liệu; rút ra kết luận.' },
  { code: 'HH2.5', component: 'HH2', description: 'Viết, trình bày báo cáo và thảo luận kết quả.' },

  // HH3: Vận dụng kiến thức, kĩ năng đã học
  { code: 'HH3.1', component: 'HH3', description: 'Vận dụng được kiến thức hoá học để phát hiện, giải thích được một số hiện tượng tự nhiên, ứng dụng trong cuộc sống.' },
  { code: 'HH3.2', component: 'HH3', description: 'Vận dụng được kiến thức hoá học để phản biện, đánh giá ảnh hưởng của một vấn đề thực tiễn.' },
  { code: 'HH3.3', component: 'HH3', description: 'Vận dụng kiến thức tổng hợp để đánh giá ảnh hưởng và đề xuất giải pháp, mô hình.' },
  { code: 'HH3.4', component: 'HH3', description: 'Định hướng được ngành, nghề sẽ lựa chọn sau khi tốt nghiệp.' },
  { code: 'HH3.5', component: 'HH3', description: 'Ứng xử thích hợp trong các tình huống có liên quan đến bản thân, gia đình và cộng đồng.' },
];

export const QUESTION_TYPES_LABEL: Record<QuestionType, string> = {
  [QuestionType.MULTIPLE_CHOICE]: 'Trắc nghiệm nhiều lựa chọn (4 phương án)',
  [QuestionType.TRUE_FALSE]: 'Trắc nghiệm Đúng/Sai (4 lệnh hỏi)',
  [QuestionType.SHORT_ANSWER]: 'Trắc nghiệm trả lời ngắn',
};

export const COGNITIVE_LEVELS_LABEL: Record<CognitiveLevel, string> = {
  [CognitiveLevel.KNOW]: 'Biết',
  [CognitiveLevel.UNDERSTAND]: 'Hiểu',
  [CognitiveLevel.APPLY]: 'Vận dụng',
};
