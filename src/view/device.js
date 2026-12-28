// Lớp touch được gắn ngay trong index.html trước khi vẽ, để màn hình không nháy qua giao diện máy tính
export const TOUCH = globalThis.document?.documentElement.classList.contains('touch') ?? false;
