/**
 * Meitu & Wink VIP Unlock Script (Shadowrocket / Surge / Loon)
 * Pattern: ^https?:\/\/(api-sub(-backup)?\.meitu\.com|api-wink\.meitumv\.com|api-sub\.(starii|pixocial)\.com)\/.*(vip|privilege|sub_info|user_info|entitlement)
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

function patchVipObject(target) {
  if (!target || typeof target !== "object" || Array.isArray(target)) return target;
  return Object.assign({}, target, VIP_DATA);
}

(function main() {
  const url = (typeof $request !== "undefined" && $request && $request.url) ? $request.url : "unknown";
  console.log("[Meitu_Wink_VIP] Hit: " + url);

  if (typeof $response === "undefined" || !$response || !$response.body) {
    console.log("[Meitu_Wink_VIP] Empty response body");
    $done({});
    return;
  }

  try {
    const obj = JSON.parse($response.body);
    if (!obj || typeof obj !== "object") {
      $done({});
      return;
    }

    const existingData = (obj.data && typeof obj.data === "object" && !Array.isArray(obj.data))
      ? obj.data
      : {};

    obj.data = patchVipObject(existingData);

    // Xử lý cấu trúc lồng nhau của /v2/user/vip_info_by_group.json
    if (existingData.vip_info && typeof existingData.vip_info === "object") {
      obj.data.vip_info = patchVipObject(existingData.vip_info);
    }
    if (existingData.sub_biz_info && typeof existingData.sub_biz_info === "object") {
      obj.data.sub_biz_info = patchVipObject(existingData.sub_biz_info);
    }
    if (existingData.vip_sign_info && typeof existingData.vip_sign_info === "object") {
      obj.data.vip_sign_info = Object.assign({}, existingData.vip_sign_info, {
        is_vip: true,
        use_vip: true,
        vip_type: 1,
        expire_date: VIP_EXPIRE_MS,
        valid_time: VIP_EXPIRE_MS,
        invalid_time: String(VIP_EXPIRE_MS)
      });
    }

    obj.is_vip = true;
    obj.use_vip = true;

    if (obj.code !== 0 && (!obj.message || String(obj.message).indexOf("404") === -1)) {
      obj.code = 0;
      obj.success = true;
    }

    console.log("[Meitu_Wink_VIP] Patched OK for: " + url);
    $done({ body: JSON.stringify(obj) });
  } catch (err) {
    console.log("[Meitu_Wink_VIP] JSON parse error: " + err);
    $done({});
  }
})();
