const cds = require("@sap/cds");
const axios = require("axios");
const fs = require("fs");
const path = require("path");

// Load accounts.json only once
const accountsFile = path.join(__dirname, "accounts.json");
const { GLOBAL_ACCOUNTS } = JSON.parse(fs.readFileSync(accountsFile, "utf8"));

module.exports = cds.service.impl(async function () {

  async function getToken(account) {
    const params = new URLSearchParams();
    params.append("grant_type", "client_credentials");
    params.append("client_id", account.clientId);
    params.append("client_secret", account.clientSecret);

    const res = await axios.post(account.authUrl, params);
    return res.data.access_token;
  }

  async function callAPI(token, url) {
    try {
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return res.data;
    } catch (e) {
      return [];
    }
  }

  async function processAllAccounts(urlType, fromDate, toDate) {
    let finalResult = { data: [] };

    for (const acc of GLOBAL_ACCOUNTS) {
      const token = await getToken(acc);

      const fullUrl = `${acc[urlType]}?fromDate=${fromDate}&toDate=${toDate}`;
      const apiData = await callAPI(token, fullUrl);

      if (apiData?.content) {
        finalResult.data.push(...apiData.content);
      } else {
        finalResult.data.push(...apiData);
      }
    }

    return finalResult;
  }

  this.on("fetchUsage", async req => {
    const { fromDate, toDate } = req.data;
    return processAllAccounts("usageUrl", fromDate, toDate);
  });

  this.on("fetchCost", async req => {
    const { fromDate, toDate } = req.data;
    return processAllAccounts("costUrl", fromDate, toDate);
  });

});
