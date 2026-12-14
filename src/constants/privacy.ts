// 개인정보 수집·이용 동의 문구 (spec §7.2, §11.5)
// ⚠️ 보유 기간(견적·문의 1년)은 사용자 결정 사항. 최종 문구는 법률 검토를 권장한다.

export type PrivacyNotice = { items: string; purpose: string; retention: string };

export const QUOTE_PRIVACY: PrivacyNotice = {
  items: "업체명(선택), 담당자명, 연락처, 이메일, 첨부 파일(선택), 받는 분 이름·연락처·배송지 주소(선택)",
  purpose: "견적 상담 및 회신, 주문 진행 안내, 제품 배송",
  retention: "수집일로부터 1년 보관 후 파기 (관계 법령에 따라 보존이 필요한 경우 해당 기간 동안 보관)",
};

export const INQUIRY_PRIVACY: PrivacyNotice = {
  items: "업체명(선택), 담당자명, 연락처, 이메일",
  purpose: "문의 확인 및 답변",
  retention: "수집일로부터 1년 보관 후 파기 (관계 법령에 따라 보존이 필요한 경우 해당 기간 동안 보관)",
};

export const SIGNUP_PRIVACY: PrivacyNotice = {
  items: "이름, 이메일, 비밀번호(암호화 저장), 연락처(선택)",
  purpose: "회원 식별, 견적·주문·디자인 내역 제공",
  retention: "회원 탈퇴 시까지 (관계 법령에 따라 보존이 필요한 경우 해당 기간 동안 보관)",
};
