function readWeRunAuthorization(wxApi = wx) {
  return new Promise((resolve, reject) => {
    wxApi.getSetting({
      success: (result) => resolve(result?.authSetting?.["scope.werun"]),
      fail: reject,
    });
  });
}

function requestWeRunAuthorization(wxApi = wx) {
  return new Promise((resolve, reject) => {
    wxApi.authorize({
      scope: "scope.werun",
      success: () => resolve(true),
      fail: reject,
    });
  });
}

module.exports = { readWeRunAuthorization, requestWeRunAuthorization };
