# Game9K design review — bản 02

**Deliverable chính:** [`game9k-design-review.html`](game9k-design-review.html).
Một HTML độc lập, mở trực tiếp bằng trình duyệt, không cần Next.js, npm,
Internet hoặc backend. Chưa phải phê duyệt thiết kế hoặc tính năng đã phát hành.

## Phạm vi

55 màn / 9 nhóm, bao phủ các nhiệm vụ của route hiện tại và kiến trúc đề xuất
trong hiến chương + tài liệu “Chiến Lược Nâng Cấp Game9K (1).md” người dùng gửi.
Các URL ghi trên màn là **route thiết kế**, không phải tuyên bố route đó đã chạy.
Staging/demo được gom theo nhiệm vụ thay vì nhân bản mọi URL thử nghiệm.

Bản 02 thêm 8 màn: sửa profile, khách xem profile private, chia sẻ Game Plan,
xem trước review public, quyền chia sẻ Highlight, khai báo nội dung/quyền build,
xác nhận bản gửi và trạng thái thu hồi build.

- Sáu luồng duyệt: người chơi; mục tiêu → plan; review → nguồn; gia đình 13+;
  Studio → thẩm định; Launchpad người lớn.
- Tìm/lọc mục lục theo tên/route/số và quyết định duyệt; đếm tiến độ duyệt.
- Góp ý local, tối đa 4.000 ký tự/màn; xuất JSON để gửi lại.
- Nhập JSON v1/v2: giới hạn 512 KB, kiểm schema, ID, trùng, trạng thái và độ dài;
  xác nhận ghi đè trước khi áp dụng. Không tự công khai hoặc phát hành tính năng.
- Form sản phẩm giữ bản nháp **trong bộ nhớ phiên**, không lưu account/server;
  xem trước review và snapshot bản gửi dùng dữ liệu mẫu vừa nhập.
- Menu mobile dùng native modal, có Tab/Shift+Tab/Escape/hoàn trả focus;
  resize desktop trả menu về sidebar. Bốn artwork SVG tự vẽ có concept khác nhau.
- In/PDF chuẩn bị cả 55 màn, bao gồm khi dùng lệnh in của trình duyệt.

## Quyền riêng tư và giới hạn

CSP chặn kết nối, form action và nguồn ngoài. Không analytics, API AI, auth,
email, upload mạng, iframe game, database, migration, checkout hoặc thu tiền.
“Nhập góp ý” chỉ đọc tệp JSON do người duyệt chọn trên máy; không upload.
Không nhập dữ liệu nhạy cảm vào demo. Local storage phụ thuộc trình duyệt,
đường dẫn file và chế độ riêng tư: xuất góp ý trước khi đổi máy/đóng bản duyệt.
Nếu local storage lỗi, ghi chú còn trong bộ nhớ để xuất; không báo đã lưu bền vững.

Profile public mặc định, có thể private, nhưng review/tên tác giả public theo
quyết định hiện tại. Highlights/ghi chú/plan private mặc định. Family 13+ là
định hướng, parent tự khai. Chính sách vị thành niên/public review, xác minh tuổi,
đồng ý hợp lệ, corpus 66/73 sách, quyền dịch, kiểm build ngoài, quyền AI/OCR/3D
và cấu trúc tài trợ vẫn là gate; UI không tự giải quyết chúng.
Các player/review/build/plan mẫu cố định thuộc concept Nhịp cầu, đã ghi nhãn rõ;
chi tiết bốn concept có tên, artwork và mô tả riêng. Không phải game thật.

## Tham khảo source, không nhập dependency

Đọc qua GitHub API; nội dung ngoài chỉ dùng tham khảo. Không chạy installer,
không chép implementation và không merge repository bên ngoài.

- [W3C aria-practices](https://github.com/w3c/aria-practices/blob/58ad8278dcda846ba4c47781a0886cab6392ddad/content/patterns/dialog-modal/examples/js/dialog.js),
  commit `58ad8278dcda846ba4c47781a0886cab6392ddad`.
  Header source nêu W3C Software License. Tham khảo vòng focus, Escape và
  hoàn trả focus; bản này tự viết trên native `<dialog>`, không nhập focus utility.
- [Hypothesis AnnotationQuote](https://github.com/hypothesis/client/blob/1c9d82c8beed244d42cb2f685ae17fdf4824ad70/src/sidebar/components/Annotation/AnnotationQuote.tsx)
  và [test](https://github.com/hypothesis/client/blob/1c9d82c8beed244d42cb2f685ae17fdf4824ad70/src/sidebar/components/Annotation/test/AnnotationQuote-test.js),
  commit `1c9d82c8beed244d42cb2f685ae17fdf4824ad70`.
  Đọc root LICENSE (điều khoản kiểu BSD-2; còn notices subcomponent), không giả
  định mọi thành phần có cùng giấy phép. Tham khảo tách quote, source và trạng thái
  orphan; không xem hiệu ứng redacted là cơ chế privacy hoặc backend thu hồi.

Không có lý do cần merge code upstream để tạo prototype HTML này.

## Kiểm thử

```sh
node --test tests/design-review-prototype.test.js
# Cần Chromium phù hợp, không tự tải trình duyệt:
FAMILY_TEST_CHROMIUM=/path/to/chromium node --test tests/design-review-prototype.test.js
```

Không có biến Chromium thì browser cases **skip**, không được báo là đã kiểm.
Bản ghi kết quả cuối của lần này nằm trong phần dưới; nguồn/tests được giữ nguyên
trong lúc chạy kiểm thử cuối. Sửa HTML sau đó phải chạy lại.

### Đánh giá chất lượng có giới hạn

Điểm 12/15 thị giác bản 01 là lịch sử, không tự nâng điểm cho bản 02. Chỉ rà ảnh
đại diện không đủ để chấm tổng 0–100 cho cả 55 màn. Cảnh báo còn lại: nhiều màn
nặng chữ, chưa quan sát người dùng thật, chưa kiểm Safari/touch/AT, chưa có corpus
Kinh Thánh được cấp quyền hoặc gameplay thật. Không gọi đây là UI production
hoàn thiện, chứng nhận WCAG, chứng minh học tập hoặc tuân thủ pháp lý.

### Kết quả bản 02 đã chạy

- `tests/design-review-prototype.test.js`: 8 ca passed, 0 fail, 0 skip.
  Trong đó 2 ca kiểm cấu trúc/phạm vi và 6 ca browser; một ca duyệt toàn bộ
  **55 × 7 = 385** tổ hợp màn/chiều rộng: 320, 360, 390, 430, 768, 1024, 1440px.
  Không tràn ngang document, không lỗi JS hoặc request HTTP từ file offline
  trong ca này. Không có nghĩa toàn bộ tương tác của 385 tổ hợp đã được thử.
- Serial scope regression cùng catalog semantic/browser + demo catalog:
  **15 passed, 0 fail, 0 skip**, 14.667ms; log
  `/tmp/design-review-v2-regression.log`. Không chạy lại full-suite sản phẩm
  cho patch chỉ thay docs/prototype/tests; kết quả full trước đó là lịch sử.
- Axe-core 4.14.1 (cài trong ignored cache, không là dependency) trên HTTP local,
  Chromium 390×844, reduced motion: **57 trạng thái**, gồm 55 màn, tổng quan,
  menu mobile. **0 automatic violation rules** cho WCAG2A/AA/2.1AA.
  Contrast **incomplete**, không được tính là pass: 18 nodes trên 11 màn
  (home, play, pause, complete, no-results, reviews, highlight-create,
  source-unavailable, private-profile, admin, suspended).
  Kết quả `.cache/design-review/axe-v2.json` là bằng chứng local, không đưa Git.
- Đã xem ảnh đại diện home desktop, menu mobile, Highlight mobile; đã chụp thêm
  home mobile, reviews, overview, submission preview. Các ảnh nằm trong ignored
  `.cache/design-review/v2-*.png`. Chưa rà thủ công tất cả 55 màn.
- Lỗi bắt được trong lúc phát triển: chọn focus control sai trong hộp nhập làm
  bước xác nhận không áp dụng dữ liệu; đã sửa và có regression. Kiểm resize
  chờ đúng media-query lifecycle thay vì giả định sự kiện đã chạy ngay khi đổi
  viewport. Import có hủy/ghi đè rõ và giữ nội dung cũ trước xác nhận.

### Ánh xạ hiện trạng sang bản duyệt

| Route/nhóm hiện tại | Màn trong atlas |
|---|---|
| `/`, `/[category]` | home, catalog, game, play, pause, complete |
| `/account`, `/gamehub-profile-demo` | auth, onboarding, profile, profile-edit, private-profile, privacy, reviews/review-edit |
| `/family` và các Family demo/staging | family, family-invite, adult-gate, family-controls, digest, consent; minh họa thẩm định/recommendation ở evidence/results |
| `/studio`, `/studio-submission-demo` | studio, submission, submission-checks, submission-preview, submission-status, suspended |
| `/studios` | studios, studio-profile |
| `/admin/review` | admin, admin-detail, recall, report |
| `/funding` | launchpad, project, funding-terms |
| `/about`, `/whitepaper` | trust, roadmap |
| Tính năng chiến lược chưa bật | search, scripture-match, results/no-results, plan-edit/plan/plan-share, Highlights/notebook/source-unavailable, Passport, AI tools |

Không có màn UI riêng cho từng API/internal migration: đó là chi tiết triển khai,
không phải trang cần người dùng duyệt. UI loading/error/offline/uncertain-write
được thể hiện ở system-states, không chứng minh endpoint đó đã được tích hợp.
