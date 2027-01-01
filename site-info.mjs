// 사이트 공통 정보. 이 파일만 고치면 푸터, 감수 표기, 검색엔진용 설명이 함께 바뀝니다.
// 주소·전화는 100semedicine.com 홈페이지에 공개된 내용을 옮겼습니다. 바뀌면 여기서 고쳐 주세요.
export const siteInfo = {
  // 대표 주소. 아래 redirectHosts 로 들어온 방문자는 이 주소로 옮겨집니다.
  origin: 'https://baekseedu.com',
  redirectHosts: ['www.baekseedu.com', 'edu.100semedicine.com'],
  siteName: '백세 교육서재',
  clinicName: '백세내과의원',
  homepage: 'https://100semedicine.com',
  address: '부산광역시 해운대구 중동1로 39, 3층',
  phone: '051-900-7711',
  // 감수자 (2026-12-10 확인)
  reviewer: '강병모 대표원장 (내과 전문의)',
  // 주제별 최종 검토일 (YYYY-MM-DD). 내용을 고치면 해당 주제 날짜를 바꿔 주세요.
  updated: {
    hypertension: '2027-01-02',
    diabetes: '2026-12-28',
    dyslipidemia: '2026-12-28',
    diet: '2026-12-10',
    exercise: '2027-01-02',
    injection: '2026-12-10',
    endoscopy: '2026-12-10',
    vaccination: '2026-12-10',
    research: '2026-12-10'
  },
  description: '백세내과의원 환자 교육자료. 고혈압, 당뇨, 고지혈증, 식단과 운동, 내시경, 예방접종을 진료 후 집에서 다시 읽을 수 있게 정리했습니다.',
  sections: {
    hypertension: { title: '고혈압', description: '고혈압 진단 기준과 발생 원인, 혈압약 치료, 약 없이 혈압을 낮추는 생활습관을 쉽게 정리한 고혈압 환자 교육자료입니다.' },
    diabetes: { title: '당뇨', description: '자가혈당 측정, 당뇨약과 인슐린 치료, 약 이외의 식사와 운동, 저혈당 대처를 쉽게 정리한 당뇨 환자 교육자료입니다.' },
    dyslipidemia: { title: '고지혈증', description: '콜레스테롤 검사 결과 읽는 법, LDL 목표, 콜레스테롤약 치료와 약 이외의 생활습관을 정리한 고지혈증 환자 교육자료입니다.' },
    diet: { title: '식단', description: '체중 관리를 위한 한 끼 식사 비율과 식단 구성 방법을 정리한 교육자료입니다.' },
    exercise: { title: '운동', description: '유산소 운동과 근력운동을 안전하게 시작하는 방법을 그림과 함께 정리한 교육자료입니다.' },
    injection: { title: '주사 치료', description: '체중 관리 주사제의 성분, 허가 기준, 주의사항을 정리한 교육자료입니다.' },
    endoscopy: { title: '내시경', description: '위내시경, 대장내시경, ERCP 준비와 검사 후 주의사항을 정리한 교육자료입니다.' },
    vaccination: { title: '예방접종', description: '대상포진, 폐렴구균, 파상풍, 간염, RSV, 수두 예방접종 안내를 정리한 교육자료입니다.' }
  }
};
