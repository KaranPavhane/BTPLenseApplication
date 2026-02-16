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


  this.on('fetchUsers', async () => {
    try {
      // 1️⃣ Load accounts.json
      const accountsPath = path.join(__dirname, 'accounts.json');
      const accountsData = JSON.parse(fs.readFileSync(accountsPath, 'utf8'));
      const accounts = accountsData.GLOBAL_ACCOUNTS || [];

      let allUsers = [];

      // 2️⃣ Loop through each account
      for (const account of accounts) {

        // Skip accounts without SCIM config
        if (!account.cf_subaccount_token || !account.cf_subaccount_user) {
          continue;
        }

        try {
          // 🔐 Get OAuth Token
          const tokenResponse = await axios.post(
            account.cf_subaccount_token,
            'grant_type=client_credentials',
            {
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              auth: {
                username: account.cf_subaccount_token_user,
                password: account.cf_subaccount_token_pwd
              }
            }
          );

          const accessToken = tokenResponse.data.access_token;

          // 👥 Fetch Users
          const userResponse = await axios.get(account.cf_subaccount_user, {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: 'application/scim+json'
            }
          });

          const data = userResponse.data;
          const users = data.resources || [];

          // 🔐 Get Token for Accounts Service
          const accountsTokenResponse = await axios.post(
            account.authUrl,
            "grant_type=client_credentials",
            {
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              auth: {
                username: account.cf_account_service_user,
                password: account.cf_account_service_pwd
              }
            }
          );

          const accountsAccessToken = accountsTokenResponse.data.access_token;

          // 📥 Fetch Subaccounts
          const subaccountsResponse = await axios.get(
            account.cf_account_service_url,
            {
              headers: {
                Authorization: `Bearer ${accountsAccessToken}`
              }
            }
          );

          const subaccounts = subaccountsResponse.data.value || [];

          const subaccountMap = new Map();

          subaccounts.forEach(sub => {
            subaccountMap.set(sub.guid, sub.displayName);
          });
          const globalAccountResponse = await axios.get(
            account.cf_global_acc_url,
            {
              headers: {
                Authorization: `Bearer ${accountsAccessToken}`
              }
            }
          );

          const globalAccount = globalAccountResponse.data;

          // Usually structure:
          const globalAccountName =
            globalAccount.displayName || globalAccount.name || null;


          // 🔄 Map users to desired structure
          const mappedUsers = users.map(user => ({
            externalId: user.externalId,
            created: user.meta?.created || null,
            username: user.userName,
            familyName: user.name?.familyName,
            givenName: user.name?.givenName,
            origin: user.origin,
            active: user.active,
            email: user.emails?.[0]?.value || null,
            previousLogonTime: user.previousLogonTime
              ? new Date(user.previousLogonTime).toISOString()
              : null,
            lastLogonTime: user.lastLogonTime
              ? new Date(user.lastLogonTime).toISOString()
              : null,
            zoneId: user.zoneId,
            // ✅ Add subaccount display name using zoneId
            subaccountName: subaccountMap.get(user.zoneId) || null,
            // ✅ Global Account Name
            globalAccountName: globalAccountName
          }));

          allUsers.push(...mappedUsers);


        } catch (accountError) {
          console.error(
            `Error processing account ${account.cf_subaccount_user}:`,
            accountError.response?.data || accountError.message
          );
        }
      }

      // 3️⃣ Return JSON string (because action returns String)
      return JSON.stringify(allUsers);

    } catch (err) {
      console.error("Fatal Error:", err.message);
      return JSON.stringify([]);
    }
  });




});
