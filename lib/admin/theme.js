// Chế độ sáng/tối của trang quản trị. Khoá mới cho giao diện V7 để mọi người bắt đầu ở nền sáng.
const KEY = 'umt_admin_theme_v7';

export function readTheme() {
  try {
    return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Trình duyệt chặn localStorage: chỉ mất phần ghi nhớ
  }
}

export const themeClass = (theme) => `admin-v7 ${theme === 'dark' ? 'dark' : ''}`;
