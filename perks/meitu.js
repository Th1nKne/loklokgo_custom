// meitu.js
// Meitu (Xiuxiu / RoboNeo / Meituyun) HTTP response modifier for Shadowrocket / Surge.
// Safe defaults: Content-Type guard, read-only passthrough when no field changes,
// timestamp-unit preservation (seconds vs milliseconds), and optional debug logging.

(function () {
  const DEBUG = false;

  if (typeof $response === "undefined" || !$response || !$response.body) {
    $done({});
    return;
  }

  const reqUrl = (typeof $request !== "undefined" && $request && $request.url) ? String($request.url) : "";
  const headers = $response.headers || {};

  // Case-insensitive header lookup
  let contentType = "";
  for (const key in headers) {
    if (Object.prototype.hasOwnProperty.call(headers, key) && key.toLowerCase() === "content-type") {
      contentType = String(headers[key] || "");
      break;
    }
  }

  // Skip non-JSON responses immediately to avoid unnecessary parsing/corruption
  if (contentType && !/json|javascript/i.test(contentType)) {
    $done({});
    return;
  }

  const rawBody = $response.body;
  if (typeof rawBody !== "string") {
    $done({});
    return;
  }

  const trimmed = rawBody.trim();
  if (!trimmed || (trimmed[0] !== "{" && trimmed[0] !== "[")) {
    $done({});
    return;
  }

  let obj;
  try {
    obj = JSON.parse(rawBody);
  } catch (e) {
    if (DEBUG) console.log("[meitu.js] JSON parse skipped:", reqUrl);
    $done({});
    return;
  }

  if (!obj || typeof obj !== "object") {
    $done({});
    return;
  }

  // Timestamps:
  // - ms (13 digits): 2099-01-01T00:00:00Z
  // - s  (10 digits, signed 32-bit safe): 2038-01-01T00:00:00Z (<= 2147483647)
  const EXPIRE_MS = 4070908800000;
  const EXPIRE_MS_STR = "4070908800000";
  const EXPIRE_SEC = 2145916800;
  const EXPIRE_SEC_STR = "2145916800";

  // Helper: preserve original timestamp format (string vs number, seconds vs ms)
  function toExpireValue(original) {
    if (typeof original === "string") {
      const digits = original.trim();
      if (/^\d{13,}$/.test(digits)) return EXPIRE_MS_STR;
      if (/^\d{9,10}$/.test(digits)) return EXPIRE_SEC_STR;
      // Non-numeric / empty string: return ms string only if caller explicitly wants it
      return EXPIRE_MS_STR;
    }
    if (typeof original === "number" && isFinite(original)) {
      return original >= 1e12 ? EXPIRE_MS : EXPIRE_SEC;
    }
    return EXPIRE_MS;
  }

  // Exact template for api-sub.meitu.com / api-sub-backup.meitu.com VIP endpoints
  const meituVipData = {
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
    expire_date: EXPIRE_MS,
    valid_time: EXPIRE_MS,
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

  if (/api-sub(?:-backup)?\.meitu\.com\/.*vip/i.test(reqUrl)) {
    const baseData = (obj.data && typeof obj.data === "object" && !Array.isArray(obj.data)) ? obj.data : {};
    obj.data = Object.assign({}, baseData, meituVipData);
    obj.is_vip = true;
    obj.use_vip = true;
    if (DEBUG) console.log("[meitu.js] patched api-sub VIP:", reqUrl);
    $done({ body: JSON.stringify(obj) });
    return;
  }

  // Only mutate timestamp keys when the enclosing object actually looks like a VIP/subscription object.
  // Prevents corrupting valid_time / invalid_time / expire_date on unrelated cache, filter, or token entries.
  const VIP_MARKER_KEYS = [
    "is_vip",
    "use_vip",
    "is_svip",
    "vip_type",
    "have_valid_contract",
    "contract_status",
    "active_sub_type",
    "current_order_invalid_time",
    "membership"
  ];

  function isVipContext(node) {
    for (let i = 0; i < VIP_MARKER_KEYS.length; i++) {
      if (Object.prototype.hasOwnProperty.call(node, VIP_MARKER_KEYS[i])) {
        return true;
      }
    }
    return false;
  }

  let changed = false;

  function setIfDifferent(node, key, value) {
    if (node[key] !== value) {
      node[key] = value;
      changed = true;
    }
  }

  function patchVipFields(node) {
    if (!node || typeof node !== "object") return;

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        patchVipFields(node[i]);
      }
      return;
    }

    const vipCtx = isVipContext(node);

    if (vipCtx) {
      if (Object.prototype.hasOwnProperty.call(node, "is_vip")) {
        setIfDifferent(node, "is_vip", typeof node.is_vip === "number" ? 1 : true);
      }
      if (Object.prototype.hasOwnProperty.call(node, "use_vip")) {
        setIfDifferent(node, "use_vip", typeof node.use_vip === "number" ? 1 : true);
      }
      if (Object.prototype.hasOwnProperty.call(node, "is_svip")) {
        setIfDifferent(node, "is_svip", typeof node.is_svip === "number" ? 1 : true);
      }
      if (Object.prototype.hasOwnProperty.call(node, "vip_type")) {
        setIfDifferent(node, "vip_type", typeof node.vip_type === "string" ? "1" : 1);
      }
      if (Object.prototype.hasOwnProperty.call(node, "have_valid_contract")) {
        setIfDifferent(node, "have_valid_contract", typeof node.have_valid_contract === "number" ? 1 : true);
      }
      if (Object.prototype.hasOwnProperty.call(node, "contract_status")) {
        setIfDifferent(node, "contract_status", typeof node.contract_status === "string" ? "1" : 1);
      }
      if (Object.prototype.hasOwnProperty.call(node, "in_trial_period")) {
        setIfDifferent(node, "in_trial_period", typeof node.in_trial_period === "number" ? 0 : false);
      }
      if (Object.prototype.hasOwnProperty.call(node, "show_renew_tip")) {
        setIfDifferent(node, "show_renew_tip", typeof node.show_renew_tip === "number" ? 0 : false);
      }

      const timeKeys = [
        "expire_date",
        "valid_time",
        "invalid_time",
        "in_valid_time",
        "current_order_invalid_time"
      ];
      for (let i = 0; i < timeKeys.length; i++) {
        const tk = timeKeys[i];
        if (Object.prototype.hasOwnProperty.call(node, tk) && node[tk] !== null && node[tk] !== "") {
          const nextVal = toExpireValue(node[tk]);
          setIfDifferent(node, tk, nextVal);
        }
      }
    }

    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = node[k];
      if (v && typeof v === "object") {
        patchVipFields(v);
      }
    }
  }

  patchVipFields(obj);

  // Critical fix: only rewrite the body if at least one field actually changed.
  // Untouched responses pass through byte-for-byte intact (preserves 64-bit IDs & signatures).
  if (!changed) {
    if (DEBUG) console.log("[meitu.js] passthrough (no VIP fields):", reqUrl);
    $done({});
    return;
  }

  if (DEBUG) console.log("[meitu.js] patched VIP fields:", reqUrl);
  $done({ body: JSON.stringify(obj) });
})();
