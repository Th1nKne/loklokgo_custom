/*
 * meitu_wink.js
 * Shadowrocket & Node.js MITM http-response script for Meitu / Xiuxiu / Wink / Starii / Pixocial
 * Verified against 180.93.120.69 & products_group.json:
 *   - Wink VIP  = commodity_id "4", level 1, "Wink会员" / "普通会员"
 *   - Wink VIP+ = commodity_id "29", level 2, "Wink SVIP" / "高级会员"
 *   - Beans     = balance.json (meiye_balance / meidou_balance / total_amount / my_credits = "99999")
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

  var EXPIRE_MS_NUM = 4070908800000;
  var EXPIRE_MS_STR = "4070908800000";
  var EXPIRE_SEC_NUM = 4070908800;
  var BEAN_AMOUNT = 99999;

  var WINK_SVIP_DATA = {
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
    derive_type_name: "高级会员",
    derive_type: 2,
    level: 2,
    level_name: "高级会员",
    in_trial_period: false,
    is_vip: true,
    is_svip: true,
    svip: true,
    show_renew_tip: false,
    vip_type: 2,
    expire_date: EXPIRE_MS_NUM,
    valid_time: EXPIRE_MS_NUM,
    invalid_time: EXPIRE_MS_STR,
    sub_type: 2,
    period_type: 1,
    contract_status: 1,
    membership: {
      id: "29",
      code: "29",
      display_name: "Wink SVIP",
      name: "Wink SVIP",
      gid: "1230010086",
      level: 2,
      level_name: "高级会员",
      vip_type: 2,
      derive_type: 2,
      is_vip: true,
      is_svip: true,
      use_vip: true,
      have_valid_contract: true,
      valid_time: EXPIRE_MS_NUM,
      expire_date: EXPIRE_MS_NUM,
      invalid_time: EXPIRE_MS_STR,
      current_order_invalid_time: EXPIRE_MS_STR
    }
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

  var isWalletOrUserEndpoint = /\/(coin_info|balance|meidou|bean|wallet|asset|user\/show)/i.test(url);

  var baseBeanKeys = [
    "meiye_balance", "meidou_balance", "total_amount", "my_credits", "meidou_available_amount",
    "bean", "beans", "bean_num", "beanNum", "bean_count", "beanCount", "bean_amount",
    "wink_bean", "winkBean", "wink_beans", "winkBeans", "wink_coin", "winkCoin",
    "ai_bean", "aiBean", "ai_beans", "aiBeans", "meidou", "meidou_num", "meidou_amount",
    "meiye_num", "meiye_amount", "free_bean", "pay_bean", "total_bean", "total_coin",
    "coin", "coins", "coin_num", "coin_amount", "credit", "credits", "credit_num",
    "balance", "available_balance", "total_balance",
    "remain_count", "remainCount", "remain_num", "remainNum",
    "left_count", "leftCount", "left_num", "leftNum",
    "free_count", "freeCount", "free_num", "freeNum",
    "available_count", "availableCount", "quota", "total_quota", "remain_quota"
  ];

  var walletExtraKeys = [
    "amount", "num", "count", "total", "total_num", "available", "usable", "remain", "surplus"
  ];

  function patchVipAndBeans(node, depth) {
    if (!node || typeof node !== "object" || depth > 10) return;
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) {
        patchVipAndBeans(node[i], depth + 1);
      }
      return;
    }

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

    var boolFalseKeys = ["is_limit", "isLimit", "need_vip", "needVip", "is_locked", "locked", "show_renew_tip"];
    for (var f = 0; f < boolFalseKeys.length; f++) {
      setTypedBool(node, boolFalseKeys[f], false);
    }

    var tierKeys = ["vip_type", "vipType", "vip_level", "vipLevel", "derive_type", "sub_type", "subType", "level"];
    for (var t = 0; t < tierKeys.length; t++) {
      var tk = tierKeys[t];
      if (Object.prototype.hasOwnProperty.call(node, tk) && typeof node[tk] === "number" && node[tk] < 2) {
        node[tk] = 2;
      }
    }

    for (var q = 0; q < baseBeanKeys.length; q++) {
      var qk = baseBeanKeys[q];
      if (Object.prototype.hasOwnProperty.call(node, qk)) {
        if (typeof node[qk] === "number") node[qk] = BEAN_AMOUNT;
        else if (typeof node[qk] === "string") node[qk] = String(BEAN_AMOUNT);
      }
    }

    if (isWalletOrUserEndpoint) {
      for (var w = 0; w < walletExtraKeys.length; w++) {
        var wk = walletExtraKeys[w];
        if (Object.prototype.hasOwnProperty.call(node, wk)) {
          if (typeof node[wk] === "number") node[wk] = BEAN_AMOUNT;
          else if (typeof node[wk] === "string" && /^\d+$/.test(node[wk])) node[wk] = String(BEAN_AMOUNT);
        }
      }
    }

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

  // 0. Meitu / Xiuxiu account profile (verified against UpLocket)
  if (
    /api\.account\.meitu\.com/i.test(url) &&
    /\/users\/show_current\.json/i.test(url)
  ) {
    var vipObj = {
      xiuxiu_vip: 2,
      list: [
        {
          app_id: 18,
          icon: "https://account.meitu.com/static/image/xiuxiu.png",
          status: 1
        }
      ]
    };
    var targetUser = null;
    if (obj.response && obj.response.user && typeof obj.response.user === "object") {
      targetUser = obj.response.user;
    } else if (obj.response && typeof obj.response === "object" && !Array.isArray(obj.response) && Object.keys(obj.response).length > 0) {
      targetUser = obj.response;
    } else if (obj.data && typeof obj.data === "object") {
      targetUser = (obj.data.user && typeof obj.data.user === "object") ? obj.data.user : obj.data;
    } else if (obj.user && typeof obj.user === "object") {
      targetUser = obj.user;
    }
    if (targetUser) {
      targetUser.vip = vipObj;
      targetUser.is_vip = true;
      targetUser.vip_type = 2;
    } else {
      obj.vip = vipObj;
      obj.is_vip = true;
      obj.vip_type = 2;
    }
    $done({ body: JSON.stringify(obj) });
    return;
  }

  // 0.5. Remap api-sub.meitu.com -> api-sub-backup.meitu.com qua captain domain_map
  if (/captain\.meitu\.com/i.test(url) && /\/v2\/app-config\/all-configs/i.test(url)) {
    if (obj.data && Array.isArray(obj.data.configs)) {
      for (var c = 0; c < obj.data.configs.length; c++) {
        if (obj.data.configs[c] && obj.data.configs[c].key === "domain_map") {
          obj.data.configs[c].value = JSON.stringify({
            domain_map: {
              "api-sub.meitu.com": "api-sub-backup.meitu.com"
            },
            cache_ttl_seconds: 86400,
            version: 9999
          });
        }
      }
      obj.data.is_etag_not_change = false;
      obj.data.etag = "custom_domain_map_9999";
    }
    $done({ body: JSON.stringify(obj) });
    return;
  }
  // 1. Wink / Meitu Virtual Account Balance (Hạt đậu / Meidou) — exact 180.93.120.69 schema
  if (/\/v1\/virtual\/account\/balance\.json/i.test(url)) {
    if (!obj.data || typeof obj.data !== "object" || Array.isArray(obj.data)) {
      obj.data = {};
    }
    obj.data.meiye_balance = String(BEAN_AMOUNT);
    obj.data.total_amount = String(BEAN_AMOUNT);
    obj.data.meiye_freeze_amount = "0";
    obj.data.my_credits = String(BEAN_AMOUNT);
    obj.data.meidou_balance = String(BEAN_AMOUNT);
    obj.data.balance = BEAN_AMOUNT;
    obj.data.meidou_available_amount = BEAN_AMOUNT;
    $done({ body: JSON.stringify(obj) });
    return;
  }

  // 2. Subscription / VIP / Group endpoints (api-sub & api-sub-backup)
  if (
    /api-sub(\-backup)?\.meitu\.com/i.test(url) &&
    /\/(vip|sub|user\/vip_info|rights|privilege|member)/i.test(url)
  ) {
    if (!obj.data || typeof obj.data !== "object" || Array.isArray(obj.data)) {
      obj.data = {};
    }
    mergeInto(obj.data, WINK_SVIP_DATA);

    obj.data.memberships = [
      {
        id: "29",
        code: "29",
        display_name: "Wink SVIP",
        name: "Wink SVIP",
        gid: "1230010086",
        level: 2,
        level_name: "高级会员",
        vip_type: 2,
        derive_type: 2,
        derive_type_name: "高级会员",
        is_vip: true,
        is_svip: true,
        use_vip: true,
        have_valid_contract: true,
        valid_time: EXPIRE_MS_NUM,
        expire_date: EXPIRE_MS_NUM,
        invalid_time: EXPIRE_MS_STR,
        current_order_invalid_time: EXPIRE_MS_STR,
        sub_type: 2,
        period_type: 1,
        contract_status: 1
      },
      {
        id: "4",
        code: "4",
        display_name: "Wink会员",
        name: "Wink会员",
        gid: "1230010086",
        level: 1,
        level_name: "普通会员",
        vip_type: 1,
        derive_type: 1,
        derive_type_name: "普通会员",
        is_vip: true,
        use_vip: true,
        have_valid_contract: true,
        valid_time: EXPIRE_MS_NUM,
        expire_date: EXPIRE_MS_NUM,
        invalid_time: EXPIRE_MS_STR,
        current_order_invalid_time: EXPIRE_MS_STR,
        sub_type: 1,
        period_type: 1,
        contract_status: 1
      }
    ];

    obj.is_vip = true;
    obj.is_svip = true;
    obj.use_vip = true;
    $done({ body: JSON.stringify(obj) });
    return;
  }

  // 3. All other Wink / Meitu / VESDK / Starii / Pixocial JSON endpoints
  if (/(meitu\.com|meitumv\.com|meituyun\.com|wink\.com|starii\.com|pixocial\.com)/i.test(url)) {
    patchVipAndBeans(obj, 0);
    $done({ body: JSON.stringify(obj) });
    return;
  }

  $done({});
})();
