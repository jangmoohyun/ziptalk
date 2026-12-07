// 데모용 초기 데이터. 임차인 앱은 우만동 202호(이서연)로 로그인한 상태입니다.
export const ME = 'b1-202';

export const BUILDINGS = [
  { id: 'b1', addr: '우만동 111-10', nick: '해솔빌라' },
  { id: 'b2', addr: '인계동 45-2', nick: '그린하우스' },
];

export const UNITS = [
  { id: 'b1-301', b: 'b1', floor: 3, ho: '301호', tenant: '정다은', rent: 600000, pay: 'paid', paidOn: '12월 1일', period: '2026.01.01 ~ 2027.12.31', deposit: '20,000,000원' },
  { id: 'b1-302', b: 'b1', floor: 3, ho: '302호', tenant: '한지우', rent: 550000, pay: 'late', period: '2025.05.01 ~ 2027.04.30', deposit: '10,000,000원' },
  { id: 'b1-201', b: 'b1', floor: 2, ho: '201호', vacant: true },
  { id: 'b1-202', b: 'b1', floor: 2, ho: '202호', tenant: '이서연', rent: 550000, pay: 'wait', auto: false, period: '2025.09.01 ~ 2027.08.31', deposit: '10,000,000원' },
  { id: 'b1-101', b: 'b1', floor: 1, ho: '101호', tenant: '김도윤', rent: 500000, pay: 'paid', paidOn: '12월 2일', period: '2025.03.01 ~ 2027.02.28', deposit: '5,000,000원' },
  { id: 'b1-102', b: 'b1', floor: 1, ho: '102호', tenant: '박준호', rent: 520000, pay: 'paid', paidOn: '12월 3일', period: '2024.03.01 ~ 2026.02.28', deposit: '5,000,000원' },
  { id: 'b2-201', b: 'b2', floor: 2, ho: '201호', tenant: '오하린', rent: 500000, pay: 'paid', paidOn: '12월 4일', period: '2025.07.01 ~ 2027.06.30', deposit: '10,000,000원' },
  { id: 'b2-202', b: 'b2', floor: 2, ho: '202호', tenant: '송민재', rent: 500000, pay: 'paid', paidOn: '12월 2일', period: '2026.02.01 ~ 2028.01.31', deposit: '10,000,000원' },
  { id: 'b2-101', b: 'b2', floor: 1, ho: '101호', tenant: '윤서준', rent: 450000, pay: 'wait', period: '2025.11.01 ~ 2027.10.31', deposit: '3,000,000원' },
  { id: 'b2-102', b: 'b2', floor: 1, ho: '102호', tenant: '최민아', rent: 480000, pay: 'paid', paidOn: '12월 1일', period: '2025.05.01 ~ 2027.04.30', deposit: '3,000,000원' },
];

// step: 1 접수, 2 임대인 확인, 3 수리 예정, 4 수리 완료
export const ISSUES = [
  { id: 'i1', unit: 'b1-202', title: '욕실 세면대 아래 누수', cat: '수도·배관', date: '12월 6일', photos: 2, slot: '평일 오후', desc: '세면대 아래 배관 연결 부위에서 물이 조금씩 새요. 지금은 수건으로 받쳐두고 있어요.', step: 3, cost: '', choice: null, settled: false, schedule: '기사 방문 예정 · 12월 10일(목) 오후 2시' },
  { id: 'i2', unit: 'b2-201', title: '보일러 온수가 안 나와요', cat: '보일러·난방', date: '12월 7일', photos: 1, slot: '부재 시 출입 허용', urgent: true, desc: '어제 저녁부터 온수가 안 나오고 보일러 화면에 에러 코드가 떠요.', step: 1, cost: '', choice: null, settled: false },
  { id: 'i3', unit: 'b1-301', title: '주방 싱크대 수전 교체', cat: '수도·배관', date: '11월 28일', photos: 3, slot: '주말', desc: '수전 손잡이가 헐거워져서 잠가도 물이 계속 새요.', step: 4, cost: '85000', choice: null, settled: false },
  { id: 'i4', unit: 'b1-202', title: '현관 도어락 배터리 경고음', cat: '전기·조명', date: '11월 21일', photos: 1, slot: '평일 오전', desc: '도어락에서 배터리 경고음이 계속 나요.', step: 4, cost: '12000', choice: 'owner', settled: true },
];

const B1_ALL = ['b1-301', 'b1-302', 'b1-202', 'b1-101', 'b1-102'];
const B2_ALL = ['b2-201', 'b2-202', 'b2-101', 'b2-102'];

export const NOTICES = [
  { id: 'n1', b: 'b1', cat: '인터넷·통신', date: '12월 8일', title: '건물 인터넷 회선 교체 공사', when: '12월 12일(금) 13:00 ~ 15:00', body: '통신 회선 교체 공사로 위 시간 동안 인터넷과 IPTV가 끊길 수 있어요. 양해 부탁드려요.', all: true, targets: B1_ALL, readBy: ['b1-301', 'b1-101', 'b1-102'] },
  { id: 'n2', b: 'b1', cat: '단수·절수', date: '12월 5일', title: '물탱크 청소로 단수돼요', when: '12월 15일(월) 10:00 ~ 14:00', body: '물탱크 청소로 위 시간 동안 물이 나오지 않아요. 미리 물을 받아두세요.', all: true, targets: B1_ALL, readBy: B1_ALL },
  { id: 'n3', b: 'b1', cat: '쓰레기·분리수거', date: '12월 1일', title: '분리수거 요일이 바뀌어요', when: '12월부터 매주 화·금 저녁 8시 이후', body: '분리수거는 1층 수거장에 배출해 주세요. 음식물 쓰레기는 전용 수거함에 넣어주세요.', all: true, targets: B1_ALL, readBy: B1_ALL },
  { id: 'n4', b: 'b2', cat: '공사·점검', date: '11월 27일', title: '소방 설비 정기 점검', when: '12월 3일(수) 오후', body: '점검자가 각 세대를 방문해요. 부재 시 미리 알려주세요.', all: true, targets: B2_ALL, readBy: B2_ALL },
];

export const BILLS = [
  { id: 'rent', name: '12월 월세', to: '임대인 김정숙 · 국민 ···1234', amt: 550000 },
  { id: 'mgmt', name: '관리비', to: '12월분 · 임대인 계좌로 함께 송금', amt: 70000 },
  { id: 'elec', name: '전기요금', to: '11월 사용분', amt: 32400 },
  { id: 'water', name: '수도요금', to: '10~11월 사용분', amt: 18200 },
  { id: 'heat', name: '난방비 (도시가스)', to: '11월 사용분', amt: 61800 },
];

export const NOTICE_CAT = {
  '인터넷·통신': ['#EDE7FB', '#5B3FB0'],
  '단수·절수': ['#E1EEFB', '#1D5FA8'],
  '쓰레기·분리수거': ['#E3F1EC', '#0B6E5A'],
  '공사·점검': ['#FDF0E1', '#9A3F07'],
  '기타': ['#EEF0F3', '#3B4250'],
};

export const NOTICE_TEMPLATES = {
  '인터넷·통신': ['건물 인터넷 회선 공사 안내', '12월 12일(금) 13:00 ~ 15:00', '통신 회선 교체 공사로 위 시간 동안 인터넷과 IPTV가 끊길 수 있어요. 양해 부탁드려요.'],
  '단수·절수': ['단수 안내', '12월 15일(월) 10:00 ~ 14:00', '배관 공사로 위 시간 동안 물이 나오지 않아요. 미리 물을 받아두시고, 공사 전후로는 절수 부탁드려요.'],
  '쓰레기·분리수거': ['분리수거 안내', '매주 화·금 저녁 8시 이후', '분리수거는 1층 수거장에 배출해 주세요. 대형 폐기물은 스티커를 붙여 따로 내놓아 주세요.'],
  '공사·점검': ['소방 설비 점검 안내', '12월 18일(목) 오후', '소방 점검을 위해 점검자가 각 세대를 방문해요. 부재 시 미리 알려주세요.'],
  '기타': ['', '', ''],
};

export const STEP_LABELS = ['접수', '임대인 확인', '수리 예정', '수리 완료'];

export const won = (n) => Number(n || 0).toLocaleString('ko-KR') + '원';
export const toNum = (v) => parseInt(String(v || '').replace(/[^0-9]/g, ''), 10) || 0;

export const isIssueOpen = (i) => i.step < 4 || !i.settled;
