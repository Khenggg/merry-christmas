/**
 * Google Apps Script nhận lời nhắn tự động từ Web Quà Tặng Giáng Sinh 3D
 * Hỗ trợ tự tách tab theo tên người nhận ("Mi Young" / "Như Ngọc") hoặc dùng riêng từng Sheet đều được!
 *
 * Cách cài (chỉ mất ~1 phút):
 * 1. Mở Google Sheets (sheets.new) -> Tiện ích mở rộng (Extensions) -> Apps Script
 * 2. Xóa code mặc định, dán toàn bộ file này vào -> Lưu (Ctrl + S)
 * 3. Bấm "Triển khai" (Deploy) -> "Tùy chọn triển khai mới" (New deployment)
 *    - Chọn loại: Ứng dụng web (Web app)
 *    - Thực thi với tư cách: Tôi (Me)
 *    - Ai có quyền truy cập: Bất kỳ ai (Anyone)
 * 4. Bấm "Triển khai" (Deploy), cấp quyền -> Copy đường link dạng:
 *    https://script.google.com/macros/s/...../exec
 *    rồi gửi link đó cho mình để gắn vào GitHub Pages!
 */

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var data = JSON.parse(raw);

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = (data.project && String(data.project).trim()) || 'LoiNhan';
    var sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Thời gian (VN)',
        'Mục / Thẻ',
        'Cảm xúc / Lựa chọn',
        'Lời nhắn',
        'Số lần bấm nút Không',
        'Màn hình',
        'ID',
      ]);
      sheet.getRange(1, 1, 1, 7).setFontWeight('bold').setBackground('#fce8b2');
      sheet.setFrozenRows(1);
    }

    var answers = Array.isArray(data.answers) ? data.answers : [];
    var section = '';
    var choiceParts = [];

    for (var i = 0; i < answers.length; i++) {
      var item = answers[i];
      if (item.questionId === 'card_ref') {
        section = item.answer || 'Thẻ cào';
      } else {
        if (!section && item.question) {
          section = item.question;
        }
        if (item.answer) {
          choiceParts.push(item.answer);
        }
      }
    }

    sheet.appendRow([
      data.localTime || Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss'),
      section || 'Phản hồi mới',
      choiceParts.join(' • '),
      data.note || '',
      typeof data.dodgeCount === 'number' ? data.dodgeCount : 0,
      data.screen || '',
      data.id || '',
    ]);

    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
      ContentService.MimeType.JSON,
    );
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) }),
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput('Christmas 3D Google Sheets Webhook is active!').setMimeType(
    ContentService.MimeType.TEXT,
  );
}
