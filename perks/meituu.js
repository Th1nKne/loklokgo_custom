/**
 * Meitu VIP Unlock Script (Shadowrocket / Surge / Loon compatible)
 * Target: ^https?:\/\/api-sub\.meitu\.com\/v\d+\/.*vip
 *
 * Lưu ý:
 * - Không chạm vào api.xiuxiu.meitu.com để tránh lỗi Internet trên iOS.
 * - Giữ nguyên request_id / cấu trúc gốc nếu có và inject trạng thái VIP.
 */

const VIP_EXPIRE_MS = 4070908800000; // 2099-01-01T00:00:00.000Z

const VIP_DATA = {
  active_sub_type: 2,
  account_type: 1,
  sub_type_name: "续期",
  active_sub_order_id: "7069961436604422668",
  trial_period_invalid_time: "",
  current_order_invalid_time: String(VIP_EXPIRE_MS),
  active_order_id: "7069961436340181123",
  limit_type: 0,
  active_sub_type_name: "续期",
  use_vip: true,
  have_valid_contract: true,
  derive_type_name: "普通会员",
  derive_type: 1,
  in_trial_period: false,
  is_vip: true,
  show_renew_tip: false,
  vip_type: 1,
  expire_date: VIP_EXPIRE_MS,
  valid_time: VIP_EXPIRE_MS,
  membership: {
    id: "4",
    display_name: "Wink会员",
    gid: "1230010086"
  },
  invalid_time: String(VIP_EXPIRE_MS),
  sub_type: 1,
  period_type: 1,
  contract_status: 1
};

(function main() {
  if (typeof $response === "undefined" || !$response || !$response.body) {
    $done({});
    return;
  }

  try {
    const obj = JSON.parse($response.body);
    if (!obj || typeof obj !== "object") {
      $done({});
      return;
    }

    // Merge vào data hiện có (nếu có) để không mất trường phụ của app
    const existingData = (obj.data && typeof obj.data === "object" && !Array.isArray(obj.data))
      ? obj.data
      : {};

    obj.data = Object.assign({}, existingData, VIP_DATA);
    obj.is_vip = true;
    obj.use_vip = true;

    // Nếu upstream trả code lỗi nhưng là endpoint vip_info, chuẩn hóa success nếu cần
    if (obj.code !== 0 && obj.message && String(obj.message).indexOf("404") === -1) {
      obj.code = 0;
      obj.success = true;
    }

    $done({ body: JSON.stringify(obj) });
  } catch (err) {
    console.log("[Meitu_VIP] JSON parse error: " + err);
    $done({});
  }
})();
