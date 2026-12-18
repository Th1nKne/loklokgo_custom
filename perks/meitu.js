// scripts/meitu.js
// Meitu (Xiuxiu / RoboNeo) VIP MITM response modifier (extracted from UpLocket MITM payload)

(function () {
  if (typeof $response === "undefined" || !$response.body) {
    $done({});
    return;
  }

  let obj;
  try {
    obj = JSON.parse($response.body);
  } catch (e) {
    $done({});
    return;
  }

  const url = ($request && $request.url) ? $request.url : "";
  const EXPIRE_MS = 4070908800000; // 2099-01-01T00:00:00Z
  const EXPIRE_STR = "4070908800000";

  const meituVipData = {
    active_sub_type: 2,
    account_type: 1,
    sub_type_name: "续期",
    active_sub_order_id: "7069961436604422668",
    trial_period_invalid_time: "",
    current_order_invalid_time: EXPIRE_STR,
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
    invalid_time: EXPIRE_STR,
    sub_type: 1,
    period_type: 1,
    contract_status: 1
  };

  // Exact UpLocket rule for api-sub.meitu.com / api-sub-backup.meitu.com *vip* endpoints
  if (/api-sub(?:-backup)?\.meitu\.com\/.*vip/i.test(url)) {
    obj.data = Object.assign({}, (obj.data && typeof obj.data === "object") ? obj.data : {}, meituVipData);
    obj.is_vip = true;
    obj.use_vip = true;
    $done({ body: JSON.stringify(obj) });
    return;
  }

  // Patch Meitu Xiuxiu / H5 / Account / Captain / RoboNeo JSON responses containing VIP flags
  function patchVipFields(node) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) patchVipFields(node[i]);
      return;
    }
    if ("is_vip" in node) node.is_vip = typeof node.is_vip === "number" ? 1 : true;
    if ("use_vip" in node) node.use_vip = typeof node.use_vip === "number" ? 1 : true;
    if ("is_svip" in node) node.is_svip = typeof node.is_svip === "number" ? 1 : true;
    if ("vip_type" in node) node.vip_type = 1;
    if ("have_valid_contract" in node) node.have_valid_contract = true;
    if ("contract_status" in node) node.contract_status = 1;
    if ("in_trial_period" in node) node.in_trial_period = false;
    if ("show_renew_tip" in node) node.show_renew_tip = false;
    if ("expire_date" in node) node.expire_date = EXPIRE_MS;
    if ("valid_time" in node) node.valid_time = typeof node.valid_time === "string" ? EXPIRE_STR : EXPIRE_MS;
    if ("invalid_time" in node) node.invalid_time = typeof node.invalid_time === "string" ? EXPIRE_STR : EXPIRE_MS;
    if ("in_valid_time" in node) node.in_valid_time = EXPIRE_MS;
    if ("current_order_invalid_time" in node) node.current_order_invalid_time = EXPIRE_STR;

    for (const k of Object.keys(node)) {
      if (node[k] && typeof node[k] === "object") {
        patchVipFields(node[k]);
      }
    }
  }

  patchVipFields(obj);
  $done({ body: JSON.stringify(obj) });
})();
