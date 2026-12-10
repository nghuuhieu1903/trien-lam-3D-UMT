// Máy trạng thái thuần của cổng đăng nhập admin.
// phase: 'checking' | 'login' | 'in'; reauth: đã vào rồi nhưng phiên hết hạn (giữ Shell, hiện lớp phủ đăng nhập).
export const INITIAL_GATE = { phase: 'checking', reauth: false };

export function gateReducer(state, event) {
  switch (event) {
    case 'session-ok':
    case 'login-ok':
      return { phase: 'in', reauth: false };
    case 'session-none':
    case 'logout':
      return { phase: 'login', reauth: false };
    case 'unauthorized':
      // Chỉ khi đang làm việc mới giữ Shell; còn lại giữ nguyên.
      return state.phase === 'in' ? { phase: 'in', reauth: true } : state;
    default:
      return state;
  }
}
