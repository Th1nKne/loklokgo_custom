/*
 * meitu_wink_vip.js
 * Shadowrocket http-response script for Meitu / Xiuxiu / Wink / Starii / Pixocial
 * Exact payload fields verified against 180.93.120.69 (UpLocket MITM proxy).
 */

(function () {
  if (typeof $response === "undefined" || !$response.body) {
    $done({});
    return;
  }

  var url = ($request && $request.url) ? $request.url : "";
  var obj;
  try {
    obj = JSON.parse($response.body);
  } catch (e) {
    $done({});
    return;
  }

  if (!obj || typeof obj !== "object") {
    $done({});
    return;
  }

  // 2099-01-01T00:00:00Z in ms (exact value used by UpLocket MITM)
  var EXPIRE_MS_NUM = 4070908800000;
  var EXPIRE_MS_STR = "4070908800000";
  var EXPIRE_SEC_NUM = 4070908800;

  var WINK_MEITU_DATA = {
    active_sub_type: 2,
    account_type: 1,
    sub_type_name: "续期",
    active_sub_order_id: "7069961436604422668",
    trial_period_invalid_time: "",
    current_order_invalid_time: EXPIRE_MS_STR,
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
    expire_date: EXPIRE_MS_NUM,
    valid_time: EXPIRE_MS_NUM,
    membership: {
      id: "4",
      display_name: "Wink会员",
      gid: "1230010086"
    },
    invalid_time: EXPIRE_MS_STR,
    sub_type: 1,
    period_type: 1,
    contract_status: 1
  };

  function mergeInto(target, src) {
    var keys = Object.keys(src);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      target[k] = src[k];
    }
  }

  function patchVipFields(node, depth) {
    if (!node || typeof node !== "object" || depth > 8) return;
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) {
        patchVipFields(node[i], depth + 1);
      }
      return;
    }

    var boolTrueKeys = [
      "is_vip", "isVip", "vip", "is_svip", "isSvip", "svip",
      "is_pro", "isPro", "is_premium", "isPremium", "has_vip", "hasVip",
      "is_valid", "isValid", "is_active", "isActive", "active",
      "use_vip", "have_valid_contract", "auto_renew_status"
    ];
    for (var b = 0; b < boolTrueKeys.length; b++) {
      var bk = boolTrueKeys[b];
      if (Object.prototype.hasOwnProperty.call(node, bk)) {
        if (typeof node[bk] === "boolean") node[bk] = true;
        else if (typeof node[bk] === "number") node[bk] = 1;
        else if (typeof node[bk] === "string" && (node[bk] === "0" || node[bk] === "false")) {
          node[bk] = node[bk] === "0" ? "1" : "true";
        }
      }
    }

    var expireKeys = [
      "expire_date", "expire_time", "expireTime", "valid_time", "validTime",
      "invalid_time", "invalidTime", "current_order_invalid_time", "end_time"
    ];
    for (var x = 0; x < expireKeys.length; x++) {
      var xk = expireKeys[x];
      if (Object.prototype.hasOwnProperty.call(node, xk)) {
        var cur = node[xk];
        if (typeof cur === "number") {
          node[xk] = cur > 100000000000 ? EXPIRE_MS_NUM : EXPIRE_SEC_NUM;
        } else if (typeof cur === "string" && /^\d+$/.test(cur)) {
          node[xk] = cur.length >= 13 ? EXPIRE_MS_STR : String(EXPIRE_SEC_NUM);
        }
      }
    }

    var keys = Object.keys(node);
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      if (node[key] && typeof node[key] === "object") {
        patchVipFields(node[key], depth + 1);
      }
    }
  }

  // Exact match for Meitu / Wink subscription endpoints (verified against 180.93.120.69)
  if (
    /api-sub(\-backup)?\.meitu\.com/i.test(url) &&
    /\/(vip|sub|user\/vip_info|rights|privilege|member)/i.test(url)
  ) {
    if (!obj.data || typeof obj.data !== "object" || Array.isArray(obj.data)) {
      obj.data = {};
    }
    mergeInto(obj.data, WINK_MEITU_DATA);
    obj.is_vip = true;
    obj.use_vip = true;
    $done({ body: JSON.stringify(obj) });
    return;
  }

  // Fallback for other Meitu / Xiuxiu / Wink / Starii / Pixocial endpoints
  if (
    /(meitu\.com|meitumv\.com|meituyun\.com|wink\.com|starii\.com|pixocial\.com)/i.test(url)
  ) {
    patchVipFields(obj, 0);
    $done({ body: JSON.stringify(obj) });
    return;
  }

  $done({});
})();
