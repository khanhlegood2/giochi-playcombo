# Game9K design review — bản 04

**Deliverable chính:** [`game9k-design-review.html`](game9k-design-review.html).
Một HTML độc lập, mở trực tiếp bằng trình duyệt, không cần Next.js, npm,
Internet hoặc backend. Chưa phải phê duyệt thiết kế hoặc tính năng đã phát hành.


## Mở link duyệt và tải file

Trong Arena, mở live preview **“Game9K · Link duyệt design · 55 màn”**.
Link cụ thể của sandbox được gửi trong chat, không hard-code vào source vì có
thể hết hạn khi phiên dừng. Đây không phải một deployment production/public cố định.

- `/#home`: bắt đầu từ giao diện trang chủ.
- `/#overview`: bản đồ 55 màn và bàn duyệt.
- `/download`: tải HTML gốc, không kèm góp ý hay form đã nhập.
- Nút **Link duyệt màn này**: chia sẻ đường dẫn/mã màn, không sao chép query,
  góp ý, concept đang chọn hoặc dữ liệu tài khoản. Người nhận thấy mẫu mặc định.
- Nút **Xem riêng UI**: tạm ẩn sidebar, metadata và panel góp ý để xem thiết kế
  giống một trang ứng dụng. **Quay lại duyệt**, **Góp ý màn này** hoặc Escape
  (khi không sửa ô nhập/mở dialog) quay lại khung duyệt.
- Góp ý không tự gửi cho người tạo: xuất JSON để gửi lại; TXT chỉ để đọc.
- Nếu đang mở bản cũ: xuất góp ý trước, rồi tải lại trang. Form sản phẩm mẫu chỉ
  giữ trong bộ nhớ phiên; góp ý lưu local phụ thuộc trình duyệt/origin.

Chạy lại preview mà không cần cài dependency hoặc khởi động Next.js:

```sh
node scripts/serve-design-review.js
# hoặc
npm run design:review
# Đổi cổng nếu cần:
DESIGN_REVIEW_PORT=3036 npm run design:review
```

Server luôn bind `0.0.0.0`, chấp nhận Host proxy của Arena và không chặn iframe.
Mặc định cổng 3026; chỉ phục vụ artifact HTML và endpoint health đọc; không phải
server duyệt file tổng quát. Không có directory listing hoặc đường nhận upload.
`/healthz` chỉ trả tên artifact, version, số màn và SHA-256, không lộ đường dẫn,
biến môi trường, cookie hoặc thông tin người dùng. `no-store` tránh giữ bản HTML
cũ, `noindex` không thay thế access control. Không nhập dữ liệu nhạy cảm vào bản
mẫu có link truy cập. Có thể tải HTML và mở offline nếu live preview dừng.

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
- Nhập JSON v1/v2/v3/v4: giới hạn 512 KB, kiểm schema, ID, trùng, trạng thái và độ dài;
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
Bản 03 còn phát hiện thay đổi từ tab khác, ngừng ghi đè và yêu cầu người duyệt
xuất/nạp lại rõ ràng. Đây là cảnh báo best-effort trên trình duyệt, không phải
transaction/lock liên tab hoặc đồng bộ máy chủ. Trình duyệt có thể không cho hiện
cảnh báo rời trang; vẫn cần chủ động xuất JSON.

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

## Bản 03 — rà tương tác và phục hồi góp ý

Giữ **55 màn**, không tăng số màn chỉ để mở rộng atlas. Không thay đổi mã ứng dụng,
backend, package, migration, quyền hoặc triển khai production.

### Thay đổi chính

- Admin mobile dùng 2 card đầy đủ nội dung/thao tác; bảng chỉ dùng khi có không
  gian desktop. Không che cột bắt buộc hoặc dùng overflow toàn trang để giấu lỗi.
- Nhãn artwork nằm trên footer nền đặc. Player có khung chữ nền đặc và chiều cao
  theo nội dung, không cắt nút khi màn hình hẹp/ngang thấp.
- Các ký hiệu trang trí không bị đọc như nội dung; đánh giá sao có số `4 / 5`
  nhìn thấy. Trạng thái duyệt là văn bản trong accessible name của link, không
  aria-label trên span generic.
- Nút nhảy thẳng tới phần góp ý và quay lại UI, có focus/scroll tương ứng.
- Tổng quan có bàn duyệt: đếm quyết định, mở màn chưa duyệt và các màn cần sửa.
  Có bản xuất TXT dễ đọc (không dùng để nhập lại); JSON v3 vẫn là định dạng trao
  đổi, bản mới đọc được JSON v1/v2/v3. Bản HTML cũ không được bảo đảm đọc v3.
- Bản nháp form khóa theo **màn + tên form**, tránh lẫn giữa hai màn đều dùng
  `data-form="share"`; xóa rỗng nội dung cũng được giữ đúng, không hiện lại mẫu
  như thể đó là nội dung vừa nhập.
- File đọc đến muộn bị bỏ qua khi đã chọn file mới hoặc đổi màn; không tự mở
  dialog muộn, không đổi quyết định khi chưa xác nhận.
- Góp ý tab khác thay đổi: giữ bản đang mở, dừng ghi tiếp và cho xuất trước khi
  **xác nhận nạp lại** từ local storage. Không tự trộn hoặc chọn người thắng.
  Đây là best-effort, không là mutex/giao dịch nguyên tử liên tab.
- Khi chưa lưu bền vững có cảnh báo thường trực và yêu cầu cảnh báo rời trang
  nếu trình duyệt hỗ trợ. Bản xuất chỉ có góp ý/quyết định, không có form email,
  ghi chú demo, thông tin profile hoặc dữ liệu chơi thử.
- Luồng duyệt kết thúc về bản đồ, không quay vòng âm thầm từ bước cuối về bước đầu.

### Bằng chứng cuối trên HTML/tests cố định

- `tests/design-review-prototype.test.js`: **13 passed**, 0 fail/skip.
  2 ca cấu trúc/phạm vi + 11 ca browser. Một ca kiểm **55 × 10 = 550** bố cục:
  bảy chiều rộng 320/360/390/430/768/1024/1440px ở cao 900px, cộng 320×568,
  568×320, 844×390. Không tràn ngang document hoặc lỗi JS/request HTTP trong
  ca mở file offline; không có nghĩa đã thử mọi tương tác của 550 bố cục.
- Serial scope regression cùng catalog semantic/browser và demo catalog:
  **20 passed, 0 fail, 0 skip**, 22.992ms;
  `/tmp/design-review-v3-regression.log`. Full-suite sản phẩm không chạy lại
  cho patch docs/prototype/tests này; không dùng kết quả cũ để tuyên bố mới.
- Axe 4.14.1, Chromium 390×844: **57 trạng thái**, 0 automatic violation rules
  WCAG2A/AA/2.1AA. Còn **11 contrast incomplete nodes / 9 màn**:
  player 2; pause/complete/no-results/reviews mỗi màn 1; highlight-create 2;
  source-unavailable/private-profile/suspended mỗi màn 1.
  Không ghi chúng thành pass. Home và admin không còn incomplete trong lần quét
  này; đây không phải chứng nhận WCAG hoặc đảm bảo cho thiết bị/AT khác.
- Kiểm cặp màu cụ thể của player, lấy từ computed styles trên khung nền đặc
  `rgb(22,35,31)`: heading `rgb(244,243,239)` **14,61:1**, đoạn hướng dẫn
  `rgb(231,239,232)` **13,84:1**. Test tính luminance và yêu cầu >=4,5:1 cho
  hai cặp này. Không suy rộng ra mọi phần tử hoặc mọi nền game.
- Kiểm đi hết 6 luồng, import cũ/mới/hủy/file lỗi/stale, hai tab thực trong cùng
  context Chromium, xuất TXT không lẫn email demo, bản nháp share tách màn,
  giá trị rỗng, focus nhảy góp ý và player nút trong khung ở màn ngang thấp.
- Tìm và sửa thêm một lỗi pointer/focus: sự kiện `change` lặp lại sau `input`
  làm dựng lại cảnh báo ngay lúc bấm nút xuất; giờ bỏ qua giá trị không đổi.
  Test xuất bản đang mở khi có xung đột tab bao phủ tình huống này.
- Ảnh local `.cache/design-review/v3-*.png`; đã xem admin 390, player 568×320
  (ảnh toàn trang), summary desktop. Đã chụp thêm home desktop/mobile, player
  portrait và Highlight. Kết quả axe `.cache/design-review/axe-v3.json`.
  Ảnh/log/cache không nhập Git hoặc gói vào file HTML.

### Đánh giá design giới hạn của lượt này

Thị giác **13/15 cho ba trạng thái vừa xem ảnh** (admin mobile, player ngang,
summary desktop): palette/token, phân cấp và control thống nhất; trừ điểm vì
mật độ chữ/cảnh báo còn cao và icon chữ chưa đồng nhất với artwork vector.
Không cộng điểm lịch sử bản 01 vào điểm này. **Tổng 0–100 của cả sản phẩm chưa
đánh giá**: còn 11 contrast incompletes, chưa xem ảnh thủ công mọi màn, chưa có
thiết bị thật/Safari/AT/user test, gameplay và nguồn Kinh Thánh có quyền vẫn chưa
được tích hợp. Không dùng design review làm lý do tự mở backend hoặc gọi vốn.

## Bổ sung và bằng chứng bản 04

- Giữ 55 màn trong một HTML; thêm chế độ xem riêng UI, chia sẻ màn và tải
  artifact gốc. Không mở rộng backend hoặc coi mẫu là tính năng đã phát hành.
- Regression đóng băng: 4 file test (prototype, server chỉ đọc, catalog semantic
  accessibility, GameHub demo catalog), **30 pass, 0 fail, 0 skip**,
  27259.867013 ms. Đây là kiểm tra theo phạm vi, không phải full suite dự án.
- Prototype hiện có 17 test gồm 550 tổ hợp màn/viewport đã nêu ở bản 03 và các
  tương tác mới: link loại query/góp ý, clipboard bị chặn, hướng dẫn offline,
  tải đúng byte HTML gốc sau khi nhập dữ liệu riêng, vào/ra chế độ xem UI và
  quay lại góp ý không mất nội dung. Server có 6 test đường dẫn/phương thức,
  proxy Host, header CSP, download, lỗi file và kiểm tra cổng.
- Axe 4.14.1: **61 trạng thái, 0 vi phạm tự động phát hiện**; còn **12 node
  contrast-incomplete ở 10 trạng thái** (9 màn bản 03 và play ở chế độ xem UI).
  Kết quả incomplete không phải pass; chưa chứng nhận WCAG/AT/Safari.
- Đã xem trực tiếp ảnh home chế độ UI 390px và dialog chia sẻ 390px: các nút,
  phần giải thích và ô copy không tràn ngang. Chưa review thị giác toàn bộ
  55 màn hay đánh giá thực nghiệm trên thiết bị thật; không chấm tổng điểm
  chất lượng 0–100 khi chưa đủ bằng chứng.
- Server preview mới đã trả `/healthz` version 4 và `/download` HTTP 200 với
  Host proxy Arena trong sandbox. Công cụ fetch bên ngoài không mở được URL;
  vì vậy **chưa xác minh độc lập khả năng truy cập từ trình duyệt bên ngoài**.
  Nếu link không mở, dùng live preview Arena hoặc tải HTML ở file viewer.
- Không có push/PR/merge/deploy, migration, upload góp ý hoặc kích hoạt dịch vụ
  sản phẩm trong vòng cập nhật này. Sáu draft Studio ngoài phạm vi giữ nguyên.

## GitHub Pages review link (user-authorized publication)

The requested stable path is
`https://khanhlegood2.github.io/giochi-playcombo/designconfirm.html` (`#home` or
`#overview`). Its publication must be confirmed by a successful Actions Pages
run; a local build alone is not deployment evidence. The one-off workflow only
copies this HTML and the unchanged legacy homepage assets. There is no Next.js
or product backend deployment. Automatic Pages publishing remains off.
Feedback remains browser-local; feedback from a sandbox/file origin does not
move automatically to the GitHub Pages origin. Export JSON before changing origin.
