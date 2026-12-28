// 4G và 5G thường chặn hai máy nối thẳng, khi đó gói tin đi vòng qua máy trung chuyển của Metered (gói miễn phí 500 MB mỗi tháng, hết thì họ ngưng tới kỳ sau).
// Tài khoản này chỉ dùng để trung chuyển nên được phép nằm trong mã công khai. Bị người khác xài ké thì vào dashboard.metered.ca, TURN Server > Credentials, xóa khóa cũ rồi thay khóa mới vào đây.
export const ICE = [
  { urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] },
  { urls: ['turn:global.relay.metered.ca:80', 'turn:global.relay.metered.ca:80?transport=tcp', 'turn:global.relay.metered.ca:443', 'turns:global.relay.metered.ca:443?transport=tcp'], username: 'f63e7b8eaf9d5e131592ab4e', credential: '9ka2t2by6Vgmb6m3' },
];
