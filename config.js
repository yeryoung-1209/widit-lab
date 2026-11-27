// Supabase 연결 설정 — 비워두면 방명록은 이 기기(localStorage)에만 저장됩니다.
// supabaseKey에는 공개용 키(anon / publishable)만 넣으세요. service_role 키는 절대 넣지 마세요.
window.WIDIT_CONFIG = {
  supabaseUrl: '',   // 예: https://xxxx.supabase.co
  supabaseKey: '',   // 예: sb_publishable_... 또는 anon 키
  table: 'guestbook',
  deviceName: 'ipad-1'
};
