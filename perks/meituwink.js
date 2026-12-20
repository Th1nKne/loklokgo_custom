/*
 * meitu_wink.js
 * Shadowrocket http-response script for Meitu / Xiuxiu / Wink / Starii / Pixocial
 * Upgraded for Wink VIP+ (SVIP), 99999 beans/credits, and Meitu/VESDK compatibility.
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
  var BEAN_AMOUNT = 99999;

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
    derive_type_name: "SVIP",
    derive_type: 2,
    in_trial_period: false,
    is_vip: true,
    is_svip: true,
    svip: true,
    show_renew_tip: false,
    vip_type: 2,
    expire_date: EXPIRE_MS_NUM,
    valid_time: EXPIRE_MS_NUM,
    membership: {
      id: "4",
      display_name: "Wink VIP+",
      gid: "1230010086",
      vip_type: 2,
      is_vip: true,
      is_svip: true,
      valid_time: EXPIRE_MS_NUM,
      expire_date: EXPIRE_MS_NUM
    },
    invalid_time: EXPIRE_MS_STR,
    sub_type: 2,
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

  function setTypedBool(node, key, val) {
    if (!Object.prototype.hasOwnProperty.call(node, key)) return;
    if (typeof node[key] === "boolean") node[key] = val;
    else if (typeof node[key] === "number") node[key] = val ? 1 : 0;
    else if (typeof node[key] === "string") {
      if (node[key] === "0" || node[key] === "1") node[key] = val ? "1" : "0";
      else if (node[key] === "false" || node[key] === "true") node[key] = val ? "true" : "false";
    }
  }

  function patchVipAndBeans(node, depth) {
    if (!node || typeof node !== "object" || depth > 10) return;
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) {
        patchVipAndBeans(node[i], depth + 1);
      }
      return;
    }

    // 1. Boolean TRUE flags (VIP, SVIP, entitlements, unlocked features)
    var boolTrueKeys = [
      "is_vip", "isVip", "vip", "is_svip", "isSvip", "svip",
      "is_pro", "isPro", "is_premium", "isPremium", "has_vip", "hasVip",
      "is_valid", "isValid", "is_active", "isActive", "active",
      "use_vip", "have_valid_contract", "auto_renew_status",
      "can_use", "canUse", "has_right", "hasRight", "has_permission",
      "is_unlock", "isUnlock", "unlocked", "is_free", "isFree", "unlimited"
    ];
    for (var b = 0; b < boolTrueKeys.length; b++) {
      setTypedBool(node, boolTrueKeys[b], true);
    }

    // 2. Boolean FALSE flags (locks, limits, ad/renew prompts)
    var boolFalseKeys = ["is_limit", "isLimit", "need_vip", "needVip", "is_locked", "locked", "show_renew_tip"];
    for (var f = 0; f < boolFalseKeys.length; f++) {
      setTypedBool(node, boolFalseKeys[f], false);
    }

    // 3. VIP / SVIP tier fields (upgrade 0 or 1 -> 2 for VIP+/SVIP)
    var tierKeys = ["vip_type", "vipType", "vip_level", "vipLevel", "derive_type", "sub_type", "subType"];
    for (var t = 0; t < tierKeys.length; t++) {
      var tk = tierKeys[t];
      if (Object.prototype.hasOwnProperty.call(node, tk) && typeof node[tk] === "number" && node[tk] < 2) {
        node[tk] = 2;
      }
    }

    // 4. Wink Beans / Credits / Quota / Balance -> 99999
    var beanKeys = [
      "bean", "beans", "bean_num", "beanNum", "bean_count", "beanCount",
      "wink_bean", "winkBean", "wink_beans", "winkBeans",
      "ai_bean", "aiBean", "ai_beans", "aiBeans", "meidou",
      "coin", "coins", "coin_num", "credit", "credits", "credit_num",
      "balance", "available_balance", "total_balance",
      "remain_count", "remainCount", "remain_num", "remainNum",
      "left_count", "leftCount", "left_num", "leftNum",
      "free_count", "freeCount", "free_num", "freeNum",
      "available_count", "availableCount", "quota", "total_quota", "remain_quota"
    ];
    for (var q = 0; q < beanKeys.length; q++) {
      var qk = beanKeys[q];
      if (Object.prototype.hasOwnProperty.call(node, qk)) {
        if (typeof node[qk] === "number") {
          node[qk] = BEAN_AMOUNT;
        } else if (typeof node[qk] === "string" && /^\d+$/.test(node[qk])) {
          node[qk] = String(BEAN_AMOUNT);
        }
      }
    }

    // 5. Expiration timestamps -> 2099
    var expireKeys = [
      "expire_date", "expire_time", "expireTime", "valid_time", "validTime",
      "invalid_time", "invalidTime", "current_order_invalid_time", "end_time", "endTime"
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
        patchVipAndBeans(node[key], depth + 1);
      }
    }
  }

  // Subscription / VIP / Group endpoints (api-sub & api-sub-backup)
  if (
    /api-sub(\-backup)?\.meitu\.com/i.test(url) &&
    /\/(vip|sub|user\/vip_info|rights|privilege|member)/i.test(url)
  ) {
    if (!obj.data || typeof obj.data !== "object" || Array.isArray(obj.data)) {
      obj.data = {};
    }
    mergeInto(obj.data, WINK_MEITU_DATA);
    if (Array.isArray(obj.data.memberships)) {
      patchVipAndBeans(obj.data.memberships, 0);
    }
    obj.is_vip = true;
    obj.is_svip = true;
    obj.use_vip = true;
    $done({ body: JSON.stringify(obj) });
    return;
  }

  // All other Wink / Meitu / VESDK / Starii / Pixocial JSON endpoints (user/show, bean, func_list, func_limit, etc.)
  if (/(meitu\.com|meitumv\.com|meituyun\.com|wink\.com|starii\.com|pixocial\.com)/i.test(url)) {
    patchVipAndBeans(obj, 0);
    $done({ body: JSON.stringify(obj) });
    return;
  }

  $done({});
})();
