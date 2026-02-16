const cds = require('@sap/cds');
const axios = require('axios');
const qs = require('qs');
const fs = require('fs');
const path = require('path');

module.exports = cds.service.impl(async function () {

  this.on('getSpacedetails', async (req) => {
    try {

      // -----------------------------
      // 1️⃣ Read accounts.json
      // -----------------------------
      const accountPath = path.join(__dirname, 'accounts.json');
      const accountData = JSON.parse(fs.readFileSync(accountPath, 'utf8'));
      const accounts = accountData.GLOBAL_ACCOUNTS;

      const allAccountsSpaces = [];

      // -----------------------------
      // 2️⃣ Loop through each CF account
      // -----------------------------
      for (let config of accounts) {

        if (!config.cftoken || !config.cf_space || !config.cf_org || !config.cf_apps || !config.cf_app_process)
          continue;

        // -----------------------------
        // 2a️⃣ Fetch OAuth Token
        // -----------------------------
        const tokenResponse = await axios.post(
          config.cftoken,
          qs.stringify({
            grant_type: config.cftoken_grant_type,
            username: config.cftoken_username,
            password: config.cftoken_password,
            client_id: config.cftoken_client_id
          }),
          { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
        );

        const accessToken = tokenResponse.data.access_token;
        if (!accessToken) continue;

        let nextSpaceUrl = config.cf_space;
        const flatResults = [];
        const orgCache = {};

        // -----------------------------
        // 2b️⃣ Fetch All Spaces (Pagination)
        // -----------------------------
        while (nextSpaceUrl) {

          const spaceResponse = await axios.get(nextSpaceUrl, {
            headers: { Authorization: `Bearer ${accessToken}` }
          });

          const spaceData = spaceResponse.data;

          for (let space of spaceData.resources) {

            const space_guid = space.guid;
            const space_created_at = space.created_at;
            const space_updated_at = space.updated_at;
            const space_name = space.name;
            const quota_guid = space.relationships?.quota?.data?.guid || null;
            const org_guid = space.relationships?.organization?.data?.guid || null;

            // -----------------------------
            // Fetch Org Name (cached)
            // -----------------------------
            let org_name = null;

            if (org_guid) {
              if (!orgCache[org_guid]) {
                const orgResponse = await axios.get(
                  `${config.cf_org}/${org_guid}`,
                  { headers: { Authorization: `Bearer ${accessToken}` } }
                );
                orgCache[org_guid] = orgResponse.data.name || null;
              }
              org_name = orgCache[org_guid];
            }

            // -----------------------------
            // Fetch Apps for Space
            // -----------------------------
            let nextAppUrl = `${config.cf_apps}?space_guids=${space_guid}`;

            while (nextAppUrl) {

              const appResponse = await axios.get(nextAppUrl, {
                headers: { Authorization: `Bearer ${accessToken}` }
              });

              const appData = appResponse.data;

              for (let app of appData.resources) {

                const appGuid = app.guid;

                // -----------------------------
                // Fetch Processes for App
                // -----------------------------
                const processUrl = config.cf_app_process.replace('app_guid', appGuid);

                const processResponse = await axios.get(processUrl, {
                  headers: { Authorization: `Bearer ${accessToken}` }
                });

                const processData = processResponse.data;

                for (let proc of processData.resources) {

                  flatResults.push({

                    // 🔹 SPACE DATA
                    space_guid,
                    space_created_at,
                    space_updated_at,
                    space_name,
                    quota_guid,
                    org_guid,
                    org_name,

                    // 🔹 APP DATA
                    app_guid: appGuid,
                    app_created_at: app.created_at,
                    app_updated_at: app.updated_at,
                    app_name: app.name,
                    state: app.state,

                    // 🔹 PROCESS DATA
                    process_guid: proc.guid,
                    process_created_at: proc.created_at,
                    process_updated_at: proc.updated_at,
                    instances: proc.instances,
                    memory_in_mb: proc.memory_in_mb,
                    disk_in_mb: proc.disk_in_mb,
                    log_rate_limit_in_bytes_per_second: proc.log_rate_limit_in_bytes_per_second

                  });

                }
              }

              nextAppUrl = appData.pagination?.next?.href || null;
            }

          }

          nextSpaceUrl = spaceData.pagination?.next?.href || null;
        }

        // -----------------------------
        // 2c️⃣ Push Account Result
        // -----------------------------
        allAccountsSpaces.push({
          account_clientId: config.clientId,
          totalRecords: flatResults.length,
          data: flatResults
        });
      }

     return JSON.stringify(allAccountsSpaces);

    } catch (error) {
      console.error('CF API Error:', error.response?.data || error.message);
      req.error(500, 'Error fetching space/app/process details');
    }
  });

});
