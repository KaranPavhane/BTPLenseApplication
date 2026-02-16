
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast"

], (Controller, JSONModel, MessageBox, MessageToast) => {
    "use strict";
    var uniqueUsageGlobalAccounts = ""
    return Controller.extend("btplense.controller.View1", {

        onInit: function () {

            const obj = new JSONModel({
                getUsageData: [],
                uniqueGlobalAccounts: [],
                uniqueServices: [],
                uniqueSubaccounts: [],
                uniqueSpaces: [],
                uniqueUsage: [],
                totalUsage: 0,
                filteredCount: 0
            });

            const costObj = new JSONModel({
                originalData: [],
                getCostData: [],
                costGlobalAccount: [],
                costSubaccount: [],
                costServices: [],
                costReportYearDate: [],
                totalCost: 0,
                costCount: 0,
                activeFilters: 0,
                subaccountCostChart: [],
                monthlyTrendChart: []
            });

            const spaceDataModel = new JSONModel({
                spaceData: [],
                iStarted: 0,
                iStopped: 0,
                iError: 0,
                iApp: 0,
                iMemoryConsume: 0
            });

            this.getView().setModel(spaceDataModel, "spaceDataModel")

            this.getView().setModel(obj, "obj");
            this.getView().setModel(costObj, "costObj");


            const usersModel = new JSONModel({
                users: [],
                totalUserCount: 0,
                notActiveCount: 0,
                newUsersCount: 0,
                IDPCount: 0
            });

            this.getView().setModel(usersModel, "usersModel");

            var today = new Date();
            var year = today.getFullYear();
            var month = today.getMonth() + 1;

            month = month < 10 ? "0" + month : month;

            this.byId("fromDatePicker").setValue(year + "-" + month + "-01");
            this.byId("toDatePicker").setValue(year + "-" + month + "-01");

            this.byId("fromDatePickerCost").setValue(year + "-" + month + "-01");
            this.byId("toDatePickerCost").setValue(year + "-" + month + "-01");



            const oModel = this.getView().getModel("obj");

            const aChartTypes = [
                { key: "column", text: "Column" },
                { key: "bar", text: "Bar" },
                { key: "line", text: "Line" },
                { key: "pie", text: "Pie" },
                { key: "area", text: "Area" },
                { key: "vertical_bullet", text: "Vertical Bullet" },
                { key: "donut", text: "Donut" },
                { key: "heatmap", text: "Heatmap" },
                { key: "radar", text: "Radar" }

            ];

            oModel.setProperty("/chartTypes", aChartTypes);

            if (aChartTypes.length) {
                oModel.setProperty("/selectedChartType", aChartTypes[0].key);
            }

        },

        onPressLoadCostData: async function () {

            sap.ui.core.BusyIndicator.show(0);

            const fromDateObj = this.byId("fromDatePickerCost").getDateValue();
            const toDateObj = this.byId("toDatePickerCost").getDateValue();

            if (!fromDateObj || !toDateObj) {
                sap.ui.core.BusyIndicator.hide();
                sap.m.MessageToast.show("Select Both From Date And To Date");
                return;
            }

            if (fromDateObj > toDateObj) {
                sap.ui.core.BusyIndicator.hide();
                sap.m.MessageToast.show("From Date Always Greater Than To Date");
                return;
            }

            const fromDate = this._formatDateToYYYYMM(fromDateObj);
            const toDate = this._formatDateToYYYYMM(toDateObj);

            const payload = { fromDate, toDate };

            const oSrvModel = this.getOwnerComponent().getModel();
            const url = oSrvModel.sServiceUrl + "/fetchCost";

            const getUniqueClean = (arr, key) => {
                return [...new Set(
                    arr.map(item => item[key]).filter(v => v !== null && v !== undefined && v !== "")
                )].sort();
            };

            const formatReportYearMonth = (yyyymm) => {
                if (!yyyymm) return "";

                const str = yyyymm.toString();
                const year = str.substring(0, 4);
                const month = str.substring(4, 6);

                const monthNames = [
                    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
                ];

                const monthIndex = parseInt(month, 10) - 1;

                return `${monthNames[monthIndex]}-${year}`;
            };

            fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            })
                .then(r => r.json())
                .then(data => {


                    const rows = data.data || [];

                    const costObj = this.getView().getModel("costObj");

                    const monthYear = (date) => {
                        const year = date.getFullYear();
                        const month = (`0${date.getMonth() + 1}`).slice(-2);
                        return `${month}-${year}`;
                    };

                    if (rows.length === 0) {
                        MessageBox.error(
                            `No Data Found with From Date ${monthYear(fromDateObj)} and To Date ${monthYear(toDateObj)}`
                        );
                        return;
                    }

                    if (rows.length !== 0) {
                        this.byId("costFilterBar").setVisible(true);
                        this.byId("costDescBlock").setVisible(true);
                        this.byId("CostInfoBar").setVisible(true);
                        this.byId("costTable").setVisible(true);
                        // this.byId("costDetailPanel").setVisible(true);
                    }

                    rows.forEach(item => {
                        item.reportYearMonthFormatted = formatReportYearMonth(item.reportYearMonth);
                    });

                    rows.sort((a, b) => {

                        const monthCompare =
                            (a.reportYearMonth || 0) - (b.reportYearMonth || 0);
                        if (monthCompare !== 0) return monthCompare;


                        const gaCompare = (a.globalAccountName || "")
                            .localeCompare(b.globalAccountName || "", undefined, { sensitivity: "base" });
                        if (gaCompare !== 0) return gaCompare;

                        const saCompare = (a.subaccountName || "")
                            .localeCompare(b.subaccountName || "", undefined, { sensitivity: "base" });
                        if (saCompare !== 0) return saCompare;

                        return (a.serviceName || "")
                            .localeCompare(b.serviceName || "", undefined, { sensitivity: "base" });
                    });

                    const originalData = rows;
                    costObj.setProperty("/originalCostData", originalData);
                    //  costObj.setProperty("/getCostData", rows);


                    const uniqueCostGlobalAccount = getUniqueClean(rows, "globalAccountName");
                    //   console.log("uniqueCostGlobalAccount : ", uniqueCostGlobalAccount);

                    const defaultGlobalAccount = uniqueCostGlobalAccount[0]
                    costObj.setProperty("/defaultGlobalAccount", defaultGlobalAccount);

                    const costDataAfterDefaultGlobalAccount = rows.filter(item =>
                        item.globalAccountName === defaultGlobalAccount
                    );

                    //    console.log("Filtered Data:", costDataAfterDefaultGlobalAccount);

                    costObj.setProperty("/getCostData", costDataAfterDefaultGlobalAccount);

                    costObj.setProperty("/costGlobalAccount", getUniqueClean(rows, "globalAccountName"));
                    costObj.setProperty("/costSubaccount", getUniqueClean(rows, "subaccountName"));
                    costObj.setProperty("/costServices", getUniqueClean(rows, "serviceName"));

                    let uniqueMonths = [];
                    let seen = new Set();

                    rows.forEach(r => {
                        if (r.reportYearMonth && !seen.has(r.reportYearMonth)) {
                            seen.add(r.reportYearMonth);
                            uniqueMonths.push(r.reportYearMonth);
                        }
                    });

                    let formattedMonths = uniqueMonths.map(m =>
                        formatReportYearMonth(m)
                    );

                    costObj.setProperty("/costReportYearDate", formattedMonths);

                    const totalCost = rows.reduce((a, b) => a + (b.cost || 0), 0);
                    costObj.setProperty("/totalCost", Number(totalCost.toFixed(2)));
                    costObj.setProperty("/costCount", rows.length);

                    const getCostDataLength = costObj.getProperty("/getCostData");


                })
                .catch(err => {
                    console.error(err);
                    sap.m.MessageToast.show("Failed to load data");
                })
                .finally(() => {
                    this.handleCostSelectionFinish();
                    sap.ui.core.BusyIndicator.hide();

                });
        },

        onCostTableUpdated: function () {

            const oTable = this.byId("costTable");
            const oBinding = oTable.getBinding("rows");
            if (!oBinding) return;

            const aContexts = oBinding.getContexts(0, oBinding.getLength());
            const oModel = this.getView().getModel("costObj");

            let prevGA = null;
            let prevSA = null;
            let prevService = null;

            aContexts.forEach(ctx => {

                const path = ctx.getPath();
                const obj = ctx.getObject();

                let displayGA = obj.globalAccountName;
                let displaySA = obj.subaccountName;
                let displayService = obj.serviceName;

                if (obj.globalAccountName === prevGA) {
                    displayGA = "";
                } else {
                    prevGA = obj.globalAccountName;
                    prevSA = null;
                    prevService = null;
                }

                if (obj.subaccountName === prevSA) {
                    displaySA = "";
                } else {
                    prevSA = obj.subaccountName;
                    prevService = null;
                }

                if (obj.serviceName === prevService) {
                    displayService = "";
                } else {
                    prevService = obj.serviceName;
                }

                oModel.setProperty(path + "/displayGlobalAccountName", displayGA);
                oModel.setProperty(path + "/displaySubaccountName", displaySA);
                oModel.setProperty(path + "/displayServiceName", displayService);

            });
        }
        ,

        _loadTop10Cost: function (selectedGloabalAccount) {
            const oModel = this.getView().getModel("costObj");
            const aCandLCostData = oModel.getProperty("/aCurrentAndLastData") || [];

            const aCostData = aCandLCostData.filter(item =>
                item.globalAccountName === selectedGloabalAccount
            );
            if (!aCostData.length) {
                oModel.setProperty("/top10Cost", []);
                return;
            }

            const now = new Date();
            const currentYM = now.getFullYear() * 100 + (now.getMonth() + 1);

            const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const lastYM = lastMonthDate.getFullYear() * 100 + (lastMonthDate.getMonth() + 1);

            const freePlans = ["free", "hana-free", "hana free", "free tier"];

            const filteredData = aCostData.filter(item => {
                const plan = (item.plan || item.planName || "").toLowerCase();
                const ym = item.reportYearMonth;
                const cost = Number(item.cost) || 0;

                const isPaidPlan = !freePlans.includes(plan);
                const isValidMonth = ym === currentYM || ym === lastYM;
                const hasCost = cost > 0;

                return isPaidPlan && isValidMonth && hasCost;;
            });

            const top10Cost = filteredData
                .sort((a, b) => (b.cost || 0) - (a.cost || 0))
                .slice(0, 10);

            if (!top10Cost) {
                oModel.setProperty("/top10Cost", []);
            }
            oModel.setProperty("/top10Cost", top10Cost);
            oModel.refresh(true);

        },

        onTop10CostTableUpdated: function () {

            const oTable = this.byId("costTop10Table");
            const oBinding = oTable.getBinding("rows");
            if (!oBinding) return;

            const aContexts = oBinding.getContexts(0, oBinding.getLength());
            const oModel = this.getView().getModel("costObj");

            let prevGA = null;
            let prevSA = null;
            let prevService = null;

            aContexts.forEach(ctx => {

                const path = ctx.getPath();
                const obj = ctx.getObject();

                let displayGA = obj.globalAccountName;
                let displaySA = obj.subaccountName;
                let displayService = obj.serviceName;

                if (obj.globalAccountName === prevGA) {
                    displayGA = "";
                } else {
                    prevGA = obj.globalAccountName;
                    prevSA = null;
                    prevService = null;
                }

                if (obj.subaccountName === prevSA) {
                    displaySA = "";
                } else {
                    prevSA = obj.subaccountName;
                    prevService = null;
                }

                if (obj.serviceName === prevService) {
                    displayService = "";
                } else {
                    prevService = obj.serviceName;
                }

                oModel.setProperty(path + "/displayGlobalAccountName", displayGA);
                oModel.setProperty(path + "/displaySubaccountName", displaySA);
                oModel.setProperty(path + "/displayServiceName", displayService);

            });
        }
        ,
        _loadTop10Usage: function (selectedGloabalAccount) {
            const oModel = this.getView().getModel("costObj");
            const aCandLCostData = oModel.getProperty("/aCurrentAndLastData") || [];

            const aCostData = aCandLCostData.filter(item =>
                item.globalAccountName === selectedGloabalAccount
            );

            if (!aCostData.length) {
                oModel.setProperty("/top10Usage", []);
                return;
            }

            const now = new Date();
            const currentYM = now.getFullYear() * 100 + (now.getMonth() + 1);

            const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const lastYM = lastMonthDate.getFullYear() * 100 + (lastMonthDate.getMonth() + 1);

            const freePlans = ["free", "hana-free", "hana free", "free tier"];

            const filteredData = aCostData.filter(item => {
                const plan = (item.plan || item.planName || "").toLowerCase().trim();
                const ym = item.reportYearMonth;
                const blocks = Number(item.chargedBlocks) || 0;

                const isPaidPlan = !freePlans.includes(plan);
                const isValidMonth = ym === currentYM || ym === lastYM;
                const hasBlocks = blocks > 0;

                return isPaidPlan && isValidMonth && hasBlocks;
            });

            const top10Usage = filteredData
                .sort((a, b) => (Number(b.chargedBlocks) || 0) - (Number(a.chargedBlocks) || 0))
                .slice(0, 10);

            if (!top10Usage) {
                oModel.setProperty("/top10Usage", []);
            }
            oModel.setProperty("/top10Usage", top10Usage);
            oModel.refresh(true);

        },

        onTop10UsageTableUpdated: function () {

            const oTable = this.byId("usageTop10Table");
            const oBinding = oTable.getBinding("rows");
            if (!oBinding) return;

            const aContexts = oBinding.getContexts(0, oBinding.getLength());
            const oModel = this.getView().getModel("costObj");

            let prevGA = null;
            let prevSA = null;
            let prevService = null;

            aContexts.forEach(ctx => {

                const path = ctx.getPath();
                const obj = ctx.getObject();

                let displayGA = obj.globalAccountName;
                let displaySA = obj.subaccountName;
                let displayService = obj.serviceName;

                if (obj.globalAccountName === prevGA) {
                    displayGA = "";
                } else {
                    prevGA = obj.globalAccountName;
                    prevSA = null;
                    prevService = null;
                }

                if (obj.subaccountName === prevSA) {
                    displaySA = "";
                } else {
                    prevSA = obj.subaccountName;
                    prevService = null;
                }

                if (obj.serviceName === prevService) {
                    displayService = "";
                } else {
                    prevService = obj.serviceName;
                }

                oModel.setProperty(path + "/displayGlobalAccountName", displayGA);
                oModel.setProperty(path + "/displaySubaccountName", displaySA);
                oModel.setProperty(path + "/displayServiceName", displayService);

            });
        }
        ,


        // _loadTop10Usage: function () {
        //     const oModel = this.getView().getModel("costObj");
        //     const aCostData = oModel.getProperty("/originalData") || [];

        //     if (!aCostData.length) {
        //         oModel.setProperty("/top10Usage", []);
        //         return;
        //     }

        //     const aExcludedPlans = [
        //         "free",
        //         "hana-free",
        //         "hana free",
        //         "free tier"
        //     ];

        //     const oNow = new Date();
        //     const iCurrentMonth =
        //         oNow.getFullYear() * 100 + (oNow.getMonth() + 1);

        //     const oLastMonth = new Date(oNow.getFullYear(), oNow.getMonth() - 1, 1);
        //     const iLastMonth =
        //         oLastMonth.getFullYear() * 100 + (oLastMonth.getMonth() + 1);

        //     const aFilteredData = aCostData.filter(item => {
        //         const sPlan = (item.plan || item.planName || "").toLowerCase();
        //         const iReportMonth = Number(item.reportYearMonth);

        //         const bIsFreePlan = aExcludedPlans.some(p =>
        //             sPlan.includes(p)
        //         );

        //         const bIsValidMonth =
        //             iReportMonth === iCurrentMonth ||
        //             iReportMonth === iLastMonth;

        //         return !bIsFreePlan && bIsValidMonth;
        //     });

        //     if (!aFilteredData.length) {
        //         oModel.setProperty("/top10Usage", []);
        //         return;
        //     }

        //     aFilteredData.forEach(item => {
        //         const quota = Number(item.quota) || 0;
        //         const actualUsage = Number(item.actualUsage) || 0;

        //         item.usagePercent = quota > 0
        //             ? (actualUsage / quota) * 100
        //             : actualUsage;
        //     });

        //     aFilteredData.sort((a, b) => b.usagePercent - a.usagePercent);

        //     const aTop10 = aFilteredData.slice(0, 10);

        //     oModel.setProperty("/top10Usage", aTop10);
        // }

        // _loadTop10Usage: function () {
        //     const oModel = this.getView().getModel("costObj");
        //     const aCostData = oModel.getProperty("/originalData") || [];

        //     if (!aCostData.length) {
        //         oModel.setProperty("/top10Usage", []);
        //         return;
        //     }

        //     const aExcludedPlans = [
        //         "free",
        //         "hana-free",
        //         "hana free",
        //         "free tier"
        //     ];

        //     const oNow = new Date();
        //     const iCurrentMonth =
        //         oNow.getFullYear() * 100 + (oNow.getMonth() + 1);

        //     const oLastMonth = new Date(oNow.getFullYear(), oNow.getMonth() - 1, 1);
        //     const iLastMonth =
        //         oLastMonth.getFullYear() * 100 + (oLastMonth.getMonth() + 1);

        //     const aFilteredData = aCostData.filter(item => {
        //         const sPlan = (item.plan || item.planName || "").toLowerCase();
        //         const iReportMonth = Number(item.reportYearMonth);

        //         const bIsFreePlan = aExcludedPlans.some(p => sPlan.includes(p));

        //         const bIsValidMonth =
        //             iReportMonth === iCurrentMonth ||
        //             iReportMonth === iLastMonth;

        //         return !bIsFreePlan && bIsValidMonth;
        //     });

        //     if (!aFilteredData.length) {
        //         oModel.setProperty("/top10Usage", []);
        //         return;
        //     }

        //     aFilteredData.forEach(item => {
        //         const quota = Number(item.quota) || 0;
        //         const actualUsage = Number(item.actualUsage) || 0;

        //         item.usageRatio = actualUsage > 0
        //             ? quota / actualUsage
        //             : 0; 
        //     });

        //     aFilteredData.sort((a, b) => b.usageRatio - a.usageRatio);

        //     const aTop10 = aFilteredData.slice(0, 10);

        //     oModel.setProperty("/top10Usage", aTop10);
        // }



        _prepareServiceCostChart: function () {
            const costObj = this.getView().getModel("costObj");
            const rows = costObj.getProperty("/matchedCostRows") || [];


            const serviceMap = {};

            rows.forEach(item => {
                const service = item.serviceName || "Unknown";
                const cost = item.cost || 0;

                if (!serviceMap[service]) {
                    serviceMap[service] = 0;
                }
                serviceMap[service] += cost;
            });

            const chartData = Object.entries(serviceMap).map(([service, total]) => {
                return {
                    ServiceName: service,
                    TotalCost: Number(total.toFixed(2))
                };
            });

            costObj.setProperty("/serviceCostChart", chartData);
        },

        _prepareSubaccountCostChart: function () {

            const costObj = this.getView().getModel("costObj");
            const rows = costObj.getProperty("/matchedCostRows") || [];


            const subMap = {};

            rows.forEach(item => {
                const sub = item.subaccountName || "Unknown";
                const cost = item.cost || 0;

                if (!subMap[sub]) {
                    subMap[sub] = 0;
                }
                subMap[sub] += cost;
            });


            const total = Object.values(subMap).reduce((a, b) => a + b, 0);


            const chartData = Object.entries(subMap).map(([sub, cost]) => {
                return {
                    SubaccountName: sub,
                    Cost: Number(cost.toFixed(2)),
                    Percentage: total > 0 ? Number(((cost / total) * 100).toFixed(2)) : 0
                };
            });

            costObj.setProperty("/subaccountCostChart", chartData);
        },

        _prepareCostMonthlyTrendChart: function () {

            const costObj = this.getView().getModel("costObj");
            const rows = costObj.getProperty("/matchedCostRows") || [];

            const monthMap = {};

            rows.forEach(item => {
                const month = item.reportYearMonthFormatted || "Unknown";
                const cost = item.cost || 0;

                if (!monthMap[month]) {
                    monthMap[month] = 0;
                }
                monthMap[month] += cost;
            });

            const chartData = Object.entries(monthMap).map(([month, cost]) => {
                return {
                    Month: month,
                    TotalCost: Number(cost.toFixed(2))
                };
            });


            chartData.sort((a, b) => a.Month.localeCompare(b.Month));

            costObj.setProperty("/monthlyTrendChart", chartData);
        },

        _preparePlanCostChart: function () {

            const costObj = this.getView().getModel("costObj");
            const rows = costObj.getProperty("/matchedCostRows") || [];

            const planMap = {};

            rows.forEach(item => {
                const plan = item.planName || "Unknown";
                const cost = item.cost || 0;

                if (!planMap[plan]) {
                    planMap[plan] = 0;
                }
                planMap[plan] += cost;
            });


            const total = Object.values(planMap).reduce((a, b) => a + b, 0);


            const chartData = Object.entries(planMap).map(([plan, cost]) => ({
                PlanName: plan,
                Cost: Number(cost.toFixed(2)),
                Percentage: total > 0 ? Number(((cost / total) * 100).toFixed(2)) : 0
            }));

            costObj.setProperty("/planCostChart", chartData);
        },


        handleCostSelectionFinish: function () {

            const costObj = this.getView().getModel("costObj");

            const originalData = costObj.getProperty("/originalCostData") || [];

            const defaultGlobalAccountkey = this.byId("cGlobalAccount").getSelectedKey();
            const globalKeys = defaultGlobalAccountkey ? [defaultGlobalAccountkey] : [];

            const subaccKeys = this.byId("cSubaccount").getSelectedKeys();
            const serviceKeys = this.byId("cService").getSelectedKeys();
            const spaceKeys = this.byId("cReportYearMonth").getSelectedKeys();

            const filteredData = originalData.filter(item => {

                const matchGlobal =
                    globalKeys.length === 0 ||
                    globalKeys.includes(item.globalAccountName);

                const matchSub =
                    subaccKeys.length === 0 ||
                    subaccKeys.includes(item.subaccountName);

                const matchService =
                    serviceKeys.length === 0 ||
                    serviceKeys.includes(item.serviceName);

                const matchMonth =
                    spaceKeys.length === 0 ||
                    spaceKeys.includes(item.reportYearMonthFormatted);

                return matchGlobal && matchSub && matchService && matchMonth;
            });

            costObj.setProperty("/getCostData", filteredData);

            this.updateActiveFilterTextOfCost();
            this.updateStatCardsOfCost();
        },

        updateActiveFilterTextOfCost: function () {

            //  const globalCount = this.byId("cGlobalAccount").getSelectedKeys().length;
            const subaccCount = this.byId("cSubaccount").getSelectedKeys().length;
            const serviceCount = this.byId("cService").getSelectedKeys().length;
            const spaceCount = this.byId("cReportYearMonth").getSelectedKeys().length;

            const totalCount = subaccCount + serviceCount + spaceCount;

            this.byId("costFiltersText").setText("Active filters: " + totalCount + " selected");

            this.byId("costFilterBox").setVisible(totalCount > 0);

        },

        onPressClearFilterOfCost: function () {

            //  this.byId("cGlobalAccount").setSelectedKey(null);
            this.byId("cSubaccount").removeAllSelectedItems();
            this.byId("cService").removeAllSelectedItems();
            this.byId("cReportYearMonth").removeAllSelectedItems();


            const oTable = this.byId("costTable");
            if (oTable) {
                const oBinding = oTable.getBinding("rows");
                if (oBinding) oBinding.filter([]);
            }

            // this.updateActiveFilterTextOfUsage();
            this.byId("costFiltersText").setText("Active filters: 0 selected");
            this.byId("costFilterBox").setVisible(false);
            //  this.updateStatCardsOfCost();

            this.handleCostSelectionFinish();

        },

        _getFilteredCostData: function () {
            // const oTable = this.byId("costTable");
            // const oBinding = oTable.getBinding("rows");

            // if (!oBinding) return [];


            // return oBinding.aIndices.map(i => oBinding.oList[i]);

            const getCostData = this.getView().getModel("costObj").getProperty("/getCostData");
            return getCostData;
        },


        onPressLoadUsageData: function () {
            sap.ui.core.BusyIndicator.show(0);

            const fromDateObj = this.byId("fromDatePicker").getDateValue();
            const toDateObj = this.byId("toDatePicker").getDateValue();

            if (!fromDateObj || !toDateObj) {
                sap.ui.core.BusyIndicator.hide();
                sap.m.MessageToast.show("Select Both From Date And To Date");
                return;
            }

            if (fromDateObj > toDateObj) {
                sap.ui.core.BusyIndicator.hide();
                sap.m.MessageToast.show("From Date Always Greater Than To Date");
                return;
            }

            const fromDate = this._formatDateToYYYYMM(fromDateObj);
            const toDate = this._formatDateToYYYYMM(toDateObj);

            const payload = { fromDate, toDate };
            const oModel = this.getView().getModel("obj");

            const getUniqueClean = (arr, key) => {
                return [...new Set(
                    arr
                        .map(item => item[key])
                        .filter(v => v !== null && v !== undefined && v !== "")
                )].sort();
            };

            const formatReportYearMonth = (yyyymm) => {
                if (!yyyymm) return "";

                const str = yyyymm.toString();
                const year = str.substring(0, 4);
                const month = str.substring(4, 6);

                const monthNames = [
                    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
                ];

                const monthIndex = parseInt(month, 10) - 1;
                return `${monthNames[monthIndex]}-${year}`;
            };

            const url = this.getView().getModel().sServiceUrl;
            const sUrl = url + "fetchUsage";

            fetch(sUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            })
                .then(response => response.json())
                .then(data => {

                    let usageData = data.data || data.content || [];

                    usageData.forEach(item => {
                        item.ReportYearMonthFormatted =
                            formatReportYearMonth(item.reportYearMonth);
                    });

                    usageData.sort((a, b) => {

                        const gaCompare = (a.globalAccountName || "")
                            .localeCompare(b.globalAccountName || "", undefined, { sensitivity: "base" });
                        if (gaCompare !== 0) return gaCompare;

                        const saCompare = (a.subaccountName || "")
                            .localeCompare(b.subaccountName || "", undefined, { sensitivity: "base" });
                        if (saCompare !== 0) return saCompare;

                        return (a.serviceName || "")
                            .localeCompare(b.serviceName || "", undefined, { sensitivity: "base" });
                    });

                    oModel.setProperty("/getUsageData", usageData);
                    oModel.setProperty("/originalUsageData", usageData);

                    const uniqueGlobalAccounts = getUniqueClean(usageData, "globalAccountName");
                    const uniqueServices = getUniqueClean(usageData, "serviceName");
                    const uniqueSubaccounts = getUniqueClean(usageData, "subaccountName");
                    const uniqueSpaces = getUniqueClean(usageData, "spaceName");
                    const uniqueUsage = getUniqueClean(usageData, "usage");

                    const totalUsage = Number(
                        usageData.reduce((sum, item) => sum + (item.usage || 0), 0).toFixed(2)
                    );

                    uniqueUsageGlobalAccounts = uniqueGlobalAccounts;
                    const defaultGlobel = uniqueUsageGlobalAccounts[0];

                    oModel.setProperty("/uniqueGlobalAccounts", uniqueGlobalAccounts);
                    oModel.setProperty("/uniqueGlobalAccountsChart", uniqueGlobalAccounts);
                    oModel.setProperty("/uniqueServices", uniqueServices);
                    oModel.setProperty("/uniqueSubaccounts", uniqueSubaccounts);
                    oModel.setProperty("/uniqueSpaces", uniqueSpaces);
                    oModel.setProperty("/uniqueUsage", uniqueUsage);
                    oModel.setProperty("/totalUsage", totalUsage);
                    oModel.setProperty("/filteredCount", usageData.length);

                    oModel.refresh(true);

                    this.byId("filterUserTable").setVisible(true);
                    this.byId("cardBox").setVisible(true);
                    this.byId("usageInfoBar").setVisible(true);
                    this.byId("UsageTable").setVisible(true);

                })
                .catch(err => {
                    console.error("API Error:", err);
                    sap.m.MessageToast.show("Failed to load data");
                })
                .finally(() => {
                    sap.ui.core.BusyIndicator.hide();
                });
        }
        ,


        onUsageTableUpdated: function () {

            const oTable = this.byId("UsageTable");
            const oBinding = oTable.getBinding("rows");

            if (!oBinding) return;

            const aContexts = oBinding.getContexts(0, oBinding.getLength());

            let prevGA = null;
            let prevSA = null;
            let prevService = null;

            const oModel = this.getView().getModel("obj");

            aContexts.forEach(ctx => {

                const path = ctx.getPath();
                const obj = ctx.getObject();

                let displayGA = obj.globalAccountName;
                let displaySA = obj.subaccountName;
                let displayService = obj.serviceName;

                if (obj.globalAccountName === prevGA) {
                    displayGA = "";
                } else {
                    prevGA = obj.globalAccountName;
                    prevSA = null;
                    prevService = null;
                }

                if (obj.subaccountName === prevSA) {
                    displaySA = "";
                } else {
                    prevSA = obj.subaccountName;
                    prevService = null;
                }

                if (obj.serviceName === prevService) {
                    displayService = "";
                } else {
                    prevService = obj.serviceName;
                }

                oModel.setProperty(path + "/displayGlobalAccountName", displayGA);
                oModel.setProperty(path + "/displaySubaccountName", displaySA);
                oModel.setProperty(path + "/displayServiceName", displayService);

            });

        },



        onPressChartGoButton: function (oEvent) {

            const selectedKey = this.byId("analyticsSegment").getSelectedKey();

            const sGlobalAccount = this.byId("uGAccountChart").getSelectedKey();

            if (!sGlobalAccount) {
                sap.m.MessageToast.show("Please select a Global Account");
                return;
            }

            if (selectedKey === "usage") {

                const obj = this.getView().getModel("obj");
                const rows = obj.getProperty("/originalUsageData") || [];   // kp changes

                const matchedRows = rows.filter(row => row.globalAccountName === sGlobalAccount);

                // console.log("Matched Usage Rows :", matchedRows);

                obj.setProperty("/matchedRows", matchedRows);
                obj.refresh(true);

                this._prepareUsageChart();
                this._prepareUsageSubaccountChart();
                this._prepareMonthlyUsageTrendChart();
                this._prepareSpaceUsageChart();

                this.byId("usageGraphBox").setVisible(true);
                this.byId("costGraphBox").setVisible(false);



            } else if (selectedKey === "cost") {

                const costObj = this.getView().getModel("costObj");
                const rows = costObj.getProperty("/originalCostData") || [];  // kp changes

                const matchedRows = rows.filter(row => row.globalAccountName === sGlobalAccount);

                // console.log("Matched Cost Rows :", matchedRows);

                costObj.setProperty("/matchedCostRows", matchedRows);
                costObj.refresh(true);

                this._prepareServiceCostChart();
                this._prepareSubaccountCostChart();
                this._prepareCostMonthlyTrendChart();
                this._preparePlanCostChart();

                this.byId("costGraphBox").setVisible(true);
                this.byId("usageGraphBox").setVisible(false);


            }
        },

        onSegmentedButtonSelect: function (oEvent) {
            const selectedKey = oEvent.getParameter("key");
            this.byId("uGAccountChart").setSelectedKey(null);
            // this.byId("usageGraphBox").setVisible(false);
            //     this.byId("costGraphBox").setVisible(false);

            if (selectedKey === "usage") {
                // this.byId("usageGraphBox").setVisible(true);
                // this.byId("costGraphBox").setVisible(false);

                const oModel = this.getView().getModel("obj");
                // const uniqueGlobalAccounts=oModel.getProperty("/uniqueGlobalAccounts");

                oModel.setProperty("/uniqueGlobalAccountsChart", uniqueUsageGlobalAccounts);
                oModel.refresh(true);

            } else if (selectedKey === "cost") {
                // this.byId("costGraphBox").setVisible(true);
                // this.byId("usageGraphBox").setVisible(false);

                const oModelCost = this.getView().getModel("costObj");
                const uniqueGlobalAccounts = oModelCost.getProperty("/costGlobalAccount");

                const oModel = this.getView().getModel("obj");
                oModel.setProperty("/uniqueGlobalAccountsChart", uniqueGlobalAccounts);

                oModel.refresh(true);

            }
        },


        getIconByLevel: function (sLevel) {
            switch (sLevel) {
                case "GA":
                    return "sap-icon://world";
                case "SUB":
                    return "sap-icon://account";
                case "SERVICE":
                    return "sap-icon://official-service";
                case "DETAIL":
                    return "sap-icon://measure";
                default:
                    return "";
            }
        },


        onNavigate: function (oEvent) {

            const oContext = oEvent.getSource().getBindingContext("obj");
            const oRowData = oContext.getObject();
            // console.log("Row Data : ", oRowData);
            const oUsageModel = new sap.ui.model.json.JSONModel(oRowData);
            this.getOwnerComponent().setModel(oUsageModel, "usage");

            this.getOwnerComponent()
                .getRouter()
                .navTo("UsageDetail", {
                    usageId: oRowData.id || oRowData.name
                });
        },


        _prepareUsageChart: function () {
            const obj = this.getView().getModel("obj");
            const rows = obj.getProperty("/matchedRows") || [];
            // console.log("_prepareUsageChart : ", rows);
            const usageMap = {};

            rows.forEach(item => {
                const service = item.serviceName || "Unknown";
                const usage = item.usage || 0;

                if (!usageMap[service]) {
                    usageMap[service] = 0;
                }
                usageMap[service] += usage;
            });

            const chartData = Object.entries(usageMap).map(([service, total]) => {
                return {
                    ServiceName: service,
                    TotalUsage: Number(total.toFixed(2))
                };
            });

            obj.setProperty("/usageChartData", chartData);
        },

        _prepareUsageSubaccountChart: function () {

            const oModel = this.getView().getModel("obj");
            const rows = oModel.getProperty("/matchedRows") || [];

            const subMap = {};

            rows.forEach(item => {
                const sub = item.subaccountName || "Unknown";
                const usage = item.usage || 0;

                if (!subMap[sub]) {
                    subMap[sub] = 0;
                }
                subMap[sub] += usage;
            });

            const total = Object.values(subMap).reduce((a, b) => a + b, 0);

            const chartData = Object.entries(subMap).map(([sub, value]) => {
                return {
                    SubaccountName: sub,
                    Usage: Number(value.toFixed(2)),
                    Percentage: total > 0 ? Number(((value / total) * 100).toFixed(2)) : 0
                };
            });

            oModel.setProperty("/usageSubaccountChart", chartData);
        }
        ,

        _prepareMonthlyUsageTrendChart: function () {
            const obj = this.getView().getModel("obj");
            const rows = obj.getProperty("/matchedRows") || [];


            const monthMap = {};
            rows.forEach(item => {
                const month = item.ReportYearMonthFormatted || "Unknown";
                const usage = item.usage || 0;
                if (!monthMap[month]) monthMap[month] = 0;
                monthMap[month] += usage;
            });


            const chartData = Object.entries(monthMap)
                .sort(([a], [b]) => a.localeCompare(b)) // Sort months
                .map(([month, total]) => ({
                    Month: month,
                    TotalUsage: Number(total.toFixed(2))
                }));

            obj.setProperty("/monthlyUsageTrendChart", chartData);
        },
        _prepareSpaceUsageChart: function () {
            const obj = this.getView().getModel("obj");
            const rows = obj.getProperty("/matchedRows") || [];


            const spaceMap = {};
            rows.forEach(item => {
                const space = item.spaceName || "Null";
                const usage = item.usage || 0;
                if (!spaceMap[space]) spaceMap[space] = 0;
                spaceMap[space] += usage;
            });


            const totalUsage = Object.values(spaceMap).reduce((a, b) => a + b, 0);
            const chartData = Object.entries(spaceMap).map(([space, usage]) => ({
                SpaceName: space,
                Usage: Number(usage.toFixed(2)),
                Percentage: totalUsage > 0 ? Number(((usage / totalUsage) * 100).toFixed(2)) : 0
            }));

            obj.setProperty("/spaceUsageChart", chartData);
        }
        ,
        _formatDateToYYYYMM: function (date) {
            const year = date.getFullYear();
            const month = (`0${date.getMonth() + 1}`).slice(-2);
            return `${year}${month}`;
        },

        // handleUsageSelectionFinish: function () {
        //     const oTable = this.byId("UsageTable");
        //     if (!oTable) return;

        //     const oBinding = oTable.getBinding("rows");
        //     if (!oBinding) return;

        //     const globalKeys = this.byId("uGAccount").getSelectedKeys();
        //     const subaccKeys = this.byId("uSubaccount").getSelectedKeys();
        //     const serviceKeys = this.byId("uService").getSelectedKeys();
        //     const spaceKeys = this.byId("uSpace").getSelectedKeys();

        //     const filters = [];

        //     const createMultiFilter = (keys, fieldName) => {
        //         if (keys.length > 0) {
        //             const innerFilters = keys.map(key =>
        //                 new sap.ui.model.Filter(fieldName, sap.ui.model.FilterOperator.EQ, key)
        //             );
        //             return new sap.ui.model.Filter({
        //                 filters: innerFilters,
        //                 and: false
        //             });
        //         }
        //         return null;
        //     };

        //     [
        //         createMultiFilter(globalKeys, "globalAccountName"),
        //         createMultiFilter(subaccKeys, "subaccountName"),
        //         createMultiFilter(serviceKeys, "serviceName"),
        //         createMultiFilter(spaceKeys, "spaceName")
        //     ].forEach(f => { if (f) filters.push(f); });

        //     oBinding.filter(filters);

        //     this.updateActiveFilterTextOfUsage();
        //     this.updateStatCardsOfUsage();
        // },


        handleUsageSelectionFinish: function () {

            const oModel = this.getView().getModel("obj");
            const originalData = oModel.getProperty("/originalUsageData") || [];

            const globalKeys = this.byId("uGAccount").getSelectedKeys();
            const subaccKeys = this.byId("uSubaccount").getSelectedKeys();
            const serviceKeys = this.byId("uService").getSelectedKeys();
            const spaceKeys = this.byId("uSpace").getSelectedKeys();

            // JS Level Filtering
            const filteredData = originalData.filter(item => {

                const matchGlobal =
                    globalKeys.length === 0 ||
                    globalKeys.includes(item.globalAccountName);

                const matchSub =
                    subaccKeys.length === 0 ||
                    subaccKeys.includes(item.subaccountName);

                const matchService =
                    serviceKeys.length === 0 ||
                    serviceKeys.includes(item.serviceName);

                const matchSpace =
                    spaceKeys.length === 0 ||
                    spaceKeys.includes(item.spaceName);

                return matchGlobal && matchSub && matchService && matchSpace;
            });

            // ✅ IMPORTANT: Set only filtered data to table model
            oModel.setProperty("/getUsageData", filteredData);

            this.updateActiveFilterTextOfUsage();
            this.updateStatCardsOfUsage();
        }
        ,

        // onPressClearFilterOfUsage: function () {
        //     this.byId("uGAccount").removeAllSelectedItems();
        //     this.byId("uSubaccount").removeAllSelectedItems();
        //     this.byId("uService").removeAllSelectedItems();
        //     this.byId("uSpace").removeAllSelectedItems();

        //     const oTable = this.byId("UsageTable");
        //     if (oTable) {
        //         const oBinding = oTable.getBinding("rows");
        //         if (oBinding) oBinding.filter([]);
        //     }

        //     this.updateActiveFilterTextOfUsage();
        //     this.byId("activeFiltersText").setText("Active filters: 0 selected");
        //     this.byId("activeFilterBox").setVisible(false);
        //     this.updateStatCardsOfUsage();
        // },

        onPressClearFilterOfUsage: function () {

            const oModel = this.getView().getModel("obj");

            // Remove selections
            this.byId("uGAccount").removeAllSelectedItems();
            this.byId("uSubaccount").removeAllSelectedItems();
            this.byId("uService").removeAllSelectedItems();
            this.byId("uSpace").removeAllSelectedItems();

            // ✅ IMPORTANT: Reset table data to original full data
            const originalData = oModel.getProperty("/originalUsageData") || [];
            oModel.setProperty("/getUsageData", originalData);

            // Optional: clear column filters also
            const oTable = this.byId("UsageTable");
            if (oTable) {
                const oBinding = oTable.getBinding("rows");
                if (oBinding) {
                    oBinding.filter([]);
                }
            }

            this.updateActiveFilterTextOfUsage();
            this.byId("activeFiltersText").setText("Active filters: 0 selected");
            this.byId("activeFilterBox").setVisible(false);

            this.updateStatCardsOfUsage();
        },



        updateActiveFilterTextOfUsage: function () {

            const globalCount = this.byId("uGAccount").getSelectedKeys().length;
            const subaccCount = this.byId("uSubaccount").getSelectedKeys().length;
            const serviceCount = this.byId("uService").getSelectedKeys().length;
            const spaceCount = this.byId("uSpace").getSelectedKeys().length;

            const totalCount = globalCount + subaccCount + serviceCount + spaceCount;

            this.byId("activeFiltersText").setText("Active filters: " + totalCount + " selected");

            this.byId("activeFilterBox").setVisible(totalCount > 0);

        },

        _getFilteredUsageData: function () {
            const oTable = this.byId("UsageTable");
            const oBinding = oTable.getBinding("rows");

            if (!oBinding) return [];

            return oBinding.aIndices.map(i => oBinding.oList[i]);
        },

        updateStatCardsOfUsage: function () {

            let filteredData = this._getFilteredUsageData();
            //  console.log("Filter Data : ",filteredData);

            const oModel = this.getView().getModel("obj");

            if (filteredData.length === 0) {
                filteredData = oModel.getProperty("/getUsageData");
            }
            oModel.setProperty("/filteredCount", filteredData.length);


            const totalUsage = Number(
                filteredData.reduce((sum, item) => sum + (item.usage || 0), 0).toFixed(2)
            );

            oModel.setProperty("/totalUsage", totalUsage);


            const getUnique = (arr, key) =>
                [...new Set(arr.map(i => i[key]).filter(Boolean))];

            oModel.setProperty("/uniqueGlobalAccounts", getUnique(filteredData, "globalAccountName"));
            oModel.setProperty("/uniqueSubaccounts", getUnique(filteredData, "subaccountName"));
            oModel.setProperty("/uniqueServices", getUnique(filteredData, "serviceName"));
            oModel.setProperty("/uniqueSpaces", getUnique(filteredData, "spaceName"));
        },

        updateStatCardsOfCost: function () {

            let filteredData = this._getFilteredCostData();
            // console.log("Cost Data After set : ", filteredData);
            const oModel = this.getView().getModel("costObj");

            if (filteredData.length === 0) {
                filteredData = oModel.getProperty("/getCostData");
                // console.log("Cost Data After set01 : ", filteredData);
            }

            oModel.setProperty("/costCount", filteredData.length);

            const totalUsage = Number(
                filteredData.reduce((sum, item) => sum + (item.cost || 0), 0).toFixed(2)
            );
            oModel.setProperty("/totalCost", totalUsage);

            const autochangeCurrency = filteredData[0].currency;
            // console.log("autochangeCurrency : ", autochangeCurrency);
            oModel.setProperty("/defaultCurrency", autochangeCurrency);

            const getUnique = (arr, key) =>
                [...new Set(arr.map(i => i[key]).filter(Boolean))];

            // oModel.setProperty("/costGlobalAccount", getUnique(filteredData, "globalAccountName"));
            oModel.setProperty("/costSubaccount", getUnique(filteredData, "subaccountName"));
            oModel.setProperty("/costServices", getUnique(filteredData, "serviceName"));
            oModel.setProperty("/costReportYearDate", getUnique(filteredData, "reportYearMonthFormatted"));


        },




        onDownloadData: function (oEvent) {
            var that = this;

            const btnId = oEvent.getSource().getId();
            let tableID = null;

            if (btnId.includes("btnDownloadUsage")) {
                tableID = "UsageTable";
            } else if (btnId.includes("btnDownloadCost")) {
                tableID = "costTable";
            } else if (btnId.includes("btnDownloadTopUsage")) {
                tableID = "usageTop10Table";
            } else if (btnId.includes("btnDownloadTopCost")) {
                tableID = "costTop10Table";
            } else if (btnId.includes("btnDownloadSpace")) {
                tableID = "spaceTable";
            } else if (btnId.includes("btnDownloadUsers")) {
                tableID = "userTable";
            }




            // console.log("Button ID :", btnId);
            // console.log("Table ID :", tableID);

            // Create ActionSheet only once
            if (!this._oActionSheet) {
                this._oActionSheet = new sap.m.ActionSheet({
                    placement: sap.m.PlacementType.Top,
                    buttons: [
                        new sap.m.Button({
                            text: "Download as PDF",
                            press: function () {
                                that._downloadFile("pdf", that._currentTableId);
                            }
                        }),
                        new sap.m.Button({
                            text: "Download as Excel",
                            press: function () {
                                that._downloadFile("excel", that._currentTableId);
                            }
                        }),
                        new sap.m.Button({
                            text: "Download as CSV",
                            press: function () {
                                that._downloadFile("csv", that._currentTableId);
                            }
                        })
                    ]
                });
            }

            // 👉 Update table ID EVERY TIME here!
            this._currentTableId = tableID;

            this._oActionSheet.openBy(oEvent.getSource());
        }
        ,


        _getCurrentTableData: function (tableID) {
            // console.log("Table ID in Current Data", tableID);

            var oTable = this.byId(tableID);
            if (!oTable) return [];

            var oBinding = oTable.getBinding("rows");
            if (!oBinding) return [];

            // Get total rows
            var iLength = oBinding.getLength();

            // Get ALL contexts, not only visible ones
            var aContexts = oBinding.getContexts(0, iLength);

            return aContexts.map(ctx => ctx.getObject());
        }
        ,

        _getVisibleColumns: function (tableID) {
            // console.log("Table ID in Visible Data", tableID);
            var oTable = this.byId(tableID);
            var aCols = [];

            oTable.getColumns().forEach(function (col) {
                if (col.getVisible()) {
                    let key = col.getSortProperty();
                    let label = col.getLabel().getText();
                    aCols.push({ key: key, label: label });
                }
            });
            return aCols;
        },

        // _getVisibleColumns: function (tableID) {

        //     var oTable = this.byId(tableID);
        //     var aCols = [];
        //     if (!oTable) {
        //         return aCols;
        //     }
        //     var aColumns = oTable.getColumns();
        //     var aItems = oTable.getItems();
        //     if (!aItems.length) {
        //         return aCols;
        //     }
        //     var aCells = aItems[0].getCells();
        //     aColumns.forEach(function (col, idx) {
        //         if (!col.getVisible()) {
        //             return;
        //         }
        //         var oHeader = col.getHeader();
        //         var label = oHeader && oHeader.getText ? oHeader.getText() : "";
        //         var oCell = aCells[idx];
        //         var key = "";

        //         if (oCell?.getBinding("text")) {
        //             key = oCell.getBinding("text").getPath();
        //         } else if (oCell?.getBinding("number")) {
        //             key = oCell.getBinding("number").getPath();
        //         }
        //         if (key) {
        //             aCols.push({ key: key, label: label });
        //         }
        //     });
        //     return aCols;
        // },




        _downloadFile: function (sType, tableID) {
            // console.log("Table ID in download  file : ", tableID);
            var aData = this._getCurrentTableData(tableID);
            if (!aData || !aData.length) {
                sap.m.MessageToast.show("No data to download");
                return;
            }
            var sTitle = "";
            if (tableID === "UsageTable")
                sTitle = "Usage_Report";
            else if (tableID === "costTable")
                sTitle = "Cost_Report";

            if (sType === "csv") {
                this._exportCSV(aData, sTitle, tableID);
            } else if (sType === "excel") {
                this._exportExcel(aData, sTitle, tableID);
            } else if (sType === "pdf") {
                this._exportPDF(aData, sTitle, tableID);
            }
        },


        _exportCSV: function (aData, sTitle, tableID) {
            var aVisibleCols = this._getVisibleColumns(tableID);

            var sCsv = aVisibleCols.map(c => c.label).join(",") + "\n";

            aData.forEach(function (oRow) {
                var aVals = aVisibleCols.map(c => oRow[c.key]);
                sCsv += aVals.join(",") + "\n";
            });

            var blob = new Blob([sCsv], { type: "text/csv;charset=utf-8;" });
            var link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = sTitle + ".csv";
            link.click();
        },


        _exportExcel: function (aData, sTitle, tableID) {
            var aVisibleCols = this._getVisibleColumns(tableID);

            var sExcel = '<table border="1"><tr>';
            aVisibleCols.forEach(c => sExcel += "<th>" + c.label + "</th>");
            sExcel += "</tr>";

            aData.forEach(function (oRow) {
                sExcel += "<tr>";
                aVisibleCols.forEach(c => {
                    sExcel += "<td>" + (oRow[c.key] || "") + "</td>";
                });
                sExcel += "</tr>";
            });

            sExcel += "</table>";

            var blob = new Blob([sExcel], { type: "application/vnd.ms-excel" });
            var link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = sTitle + ".xls";
            link.click();
        },

        _exportPDF: function (aData, sTitle, tableID) {
            var aVisibleCols = this._getVisibleColumns(tableID);

            function esc(s) {
                return (s || "").toString().replace(/[&<>"']/g, c =>
                    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
                );
            }

            var sTable = "<table><thead><tr>";
            aVisibleCols.forEach(c => sTable += "<th>" + esc(c.label) + "</th>");
            sTable += "</tr></thead><tbody>";

            aData.forEach(function (oRow) {
                sTable += "<tr>";
                aVisibleCols.forEach(c => sTable += "<td>" + esc(oRow[c.key] || "") + "</td>");
                sTable += "</tr>";
            });
            sTable += "</tbody></table>";

            var sHTML = `
                <html>
                    <head>
                        <style>
                            @page {
                                size: A4 landscape;
                                margin: 20px;
                            }

                            * {
                                -webkit-print-color-adjust: exact !important;
                                print-color-adjust: exact !important;
                            }

                            body {
                                padding-bottom: 60px; 
                                font-family: Arial, sans-serif;
                            }

                            table { 
                                width: 100%; 
                                border-collapse: collapse; 
                            }

                            tr {
                                page-break-inside: avoid !important;
                                break-inside: avoid !important;
                            }

                            th { 
                                background: #333 !important;
                                color: #fff !important;
                                font-weight: bold;
                                padding: 8px;
                                border: 1px solid #000;
                                text-align: left;
                            }

                            td { 
                                border: 1px solid #000; 
                                padding: 6px; 
                                vertical-align: top;
                                color: #000;
                            }

                        </style>
                    </head>
                    <body>
                        <h2>${esc(sTitle)}</h2>
                        ${sTable}
                    </body>
                </html>
            `;

            var iframe = document.createElement("iframe");
            iframe.style.width = "0";
            iframe.style.height = "0";
            document.body.appendChild(iframe);

            iframe.contentDocument.open();
            iframe.contentDocument.write(sHTML);
            iframe.contentDocument.close();

            setTimeout(() => {
                iframe.contentWindow.print();
                document.body.removeChild(iframe);
            }, 500);
        },

        // formatPlanState: function (sValue) {
        //     if (!sValue) {
        //         return "None";
        //     }
        //     const value = sValue.toLowerCase();
        //     return (value === "free" || value === "hana-free" || value === "hana free" || value === "free tier")
        //         ? "Success"
        //         : "None";
        // },

        formatPlanInverted: function (sValue) {
            if (!sValue) return false;

            const value = sValue.toLowerCase().trim();

            return (
                value === "free" ||
                value === "hana-free" ||
                value === "hana free" ||
                value === "free tier"
            );
        }

        , formatPlanState: function (sValue) {
            if (!sValue) return "None";

            const value = sValue.toLowerCase().trim();

            if (
                value === "free" ||
                value === "hana-free" ||
                value === "hana free" ||
                value === "free tier"
            ) {
                return "Success";   // Green
            }

            return "None"; // Normal text look
        },


        onTabChange: function (oEvent) {
            const sKey = oEvent.getParameter("key");
            // console.log("Selected Tab Key:", sKey);

            if (sKey === "top10Usage") {

                this._LoadCLMonthData(sKey);

                // this.byId("usageTop10Table").setVisible(true);
                // this.byId("top10UsageInfoBar").setVisible(true);

            }
            else if (sKey === "top10Cost") {

                this._LoadCLMonthData(sKey);

                // this.byId("top10CostInfoBar").setVisible(true);
                // this.byId("costTop10Table").setVisible(true);
            }
            else if (sKey === "space") {
                // console.log("Space Tab trigger ");

                this._LoadSpaceModelData();
            }

            else if (sKey === "users") {
                // console.log("Users Tab ");
                this._LoadUsersData();
            }
        },

        _LoadUsersData: async function () {

            const oView = this.getView();
            oView.setBusy(true);

            try {

                const oModel = this.getOwnerComponent().getModel();
                const sUrl = oModel.sServiceUrl + "fetchUsers";

                const formatReportYearMonthDate = (sDate) => {
                    if (!sDate) return "";

                    const oDate = new Date(sDate);
                    if (isNaN(oDate)) return "";

                    const day = String(oDate.getUTCDate()).padStart(2, "0");

                    const monthNames = [
                        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
                    ];

                    const month = monthNames[oDate.getUTCMonth()];
                    const year = oDate.getUTCFullYear();

                    return `${day}/${month}/${year}`;
                };

                const response = await fetch(sUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({})
                });

                if (!response.ok) {
                    throw new Error("HTTP error! Status: " + response.status);
                }

                const data = await response.json();

                let aUsersData = [];
                if (data?.value) {
                    aUsersData = typeof data.value === "string"
                        ? JSON.parse(data.value)
                        : data.value;
                }

                const aUniqueGlobalAccounts = [
                    ...new Set(aUsersData.map(item => item.globalAccountName))
                ];

                console.log("Unique User Global Account : ", aUniqueGlobalAccounts);

                const userModel = this.getView().getModel("usersModel");

                userModel.setProperty("/uniqueUsersGA", aUniqueGlobalAccounts);


                userModel.setProperty("/usersOriginalData", aUsersData);
                //  console.log("User Data : ", aUsersData);

                // userModel.setProperty("/notActiveUsers", aNotActiveUsers);
                // userModel.setProperty("/notActiveCount", aNotActiveUsers.length);

                // userModel.setProperty("/newUsers", aNewUsers);
                // userModel.setProperty("/newUsersCount", aNewUsers.length);

                // console.log("Not Active Users:", aNotActiveUsers);
                // console.log("New Users:", aNewUsers);

            } catch (err) {
                console.error("Error:", err);
                sap.m.MessageToast.show("Failed to load user data");
            } finally {
                oView.setBusy(false);
            }
        },

        onPressUsersGoButton: function () {
            const userModel = this.getView().getModel("usersModel");
            const originalUsersData = userModel.getProperty("/usersOriginalData");
            //  console.log("User Data in user Go button : ", originalUsersData);

            const sKey = this.byId("uGAccountUsers").getSelectedKey();
            if (!sKey) {
                MessageToast.show("Please Select Global Account");
                return;
            }
            const aUsersData = originalUsersData.filter(item => item.globalAccountName === sKey);

            //  console.log("Filtered Users Data : ", aUsersData);

            const formatReportYearMonthDate = (sDate) => {
                if (!sDate) return "";

                const oDate = new Date(sDate);
                if (isNaN(oDate)) return "";

                const day = String(oDate.getUTCDate()).padStart(2, "0");

                const monthNames = [
                    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
                ];

                const month = monthNames[oDate.getUTCMonth()];
                const year = oDate.getUTCFullYear();

                return `${day}/${month}/${year}`;
            };

            const currentDate = new Date();

            const oneMonthAgo = new Date();
            oneMonthAgo.setMonth(currentDate.getMonth() - 1);

            //    console.log("one Month Ago : ", oneMonthAgo);

            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(currentDate.getDate() - 7);
            //    console.log("Seven Days Ago : ", sevenDaysAgo);
            let aNotActiveUsers = [];
            let aNewUsers = [];

            aUsersData.forEach(item => {

                item.created01 = formatReportYearMonthDate(item.created);
                item.lastLogonTime01 = formatReportYearMonthDate(item.lastLogonTime);
                item.previousLogonTime01 = formatReportYearMonthDate(item.previousLogonTime);

                const lastLoginValue = item.lastLogonTime;

                if (lastLoginValue) {
                    const previousLoginDate = new Date(lastLoginValue);
                    if (!isNaN(previousLoginDate) && previousLoginDate < oneMonthAgo) {
                        aNotActiveUsers.push(item);
                    }
                }

                const createdDate = new Date(item.created);

                if (createdDate && createdDate >= sevenDaysAgo) {
                    aNewUsers.push(item);
                }

            });

            // const aSapDefaultUsers = aUsersData.filter(item =>
            //     item.origin === "sap.default"
            // );

            const uniqueOrigins = [...new Set(aUsersData.map(item => item.origin))];

            // console.log("Unique Origins:", uniqueOrigins);
            // console.log("Total Unique Count:", uniqueOrigins.length);

            userModel.setProperty("/IDPData", uniqueOrigins);
            userModel.setProperty("/IDPCount", uniqueOrigins.length);
            userModel.setProperty("/totalUserCount", aUsersData.length);

            userModel.setProperty("/notActiveUsers", aNotActiveUsers);
            userModel.setProperty("/notActiveCount", aNotActiveUsers.length);

            userModel.setProperty("/newUsers", aNewUsers);
            userModel.setProperty("/newUsersCount", aNewUsers.length);

            // console.log("Not Active Users:", aNotActiveUsers);
            // console.log("New Users:", aNewUsers);
            userModel.setProperty("/users", aUsersData);

            this.byId("userCardInfoBar").setVisible(true);
            this.byId("userTable").setVisible(true);

        },


        onUsersTableUpdated: function () {

            const oTable = this.byId("userTable");
            const oBinding = oTable.getBinding("rows");
            if (!oBinding) return;

            const aContexts = oBinding.getContexts(0, oBinding.getLength());
            const oModel = this.getView().getModel("usersModel");

            let prevGA = null;
            let prevSA = null;


            aContexts.forEach(ctx => {

                const path = ctx.getPath();
                const obj = ctx.getObject();

                let displayGA = obj.globalAccountName;
                let displaySA = obj.subaccountName;


                if (obj.globalAccountName === prevGA) {
                    displayGA = "";
                } else {
                    prevGA = obj.globalAccountName;
                    prevSA = null;

                }

                if (obj.subaccountName === prevSA) {
                    displaySA = "";
                } else {
                    prevSA = obj.subaccountName;

                }



                oModel.setProperty(path + "/displayGlobalAccountName", displayGA);
                oModel.setProperty(path + "/displaySubaccountName", displaySA);

            });
        },


        _LoadSpaceModelData: async function () {

            const oView = this.getView();
            oView.setBusy(true);

            try {

                const spaceModel = this.getOwnerComponent().getModel("spaceModel");
                const url = spaceModel.sServiceUrl + "getSpacedetails";

                //  console.log("SURL : ", url);

                const formatReportYearMonthDate = (sDate) => {
                    if (!sDate) return "";

                    const oDate = new Date(sDate);
                    if (isNaN(oDate)) return "";

                    const day = String(oDate.getUTCDate()).padStart(2, "0");

                    const monthNames = [
                        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
                    ];

                    const month = monthNames[oDate.getUTCMonth()];
                    const year = oDate.getUTCFullYear();

                    return `${day}/${month}/${year}`;
                };


                const response = await fetch(url, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({})
                });

                const data = await response.json();

                let mergedArray = [];
                if (data?.value) {
                    mergedArray = typeof data.value === "string"
                        ? JSON.parse(data.value)
                        : data.value;
                }

                //   console.log("Space Data : ", mergedArray);

                const aSpaceData = mergedArray.flatMap(obj => obj.data || []);

                //    console.log("Merged Space Data : ", aSpaceData);

                aSpaceData.sort((a, b) => {
                    if (a.org_name === b.org_name) {
                        return a.space_name.localeCompare(b.space_name);
                    }
                    return a.org_name.localeCompare(b.org_name);
                });

                aSpaceData.forEach(item => {
                    item.space_created_at01 = formatReportYearMonthDate(item.space_created_at);
                    item.space_updated_at01 = formatReportYearMonthDate(item.space_updated_at);
                    item.process_created_at01 = formatReportYearMonthDate(item.process_created_at);
                    item.process_updated_at01 = formatReportYearMonthDate(item.process_updated_at);
                });


                const spaceDataModel = oView.getModel("spaceDataModel");

                const aUniqueGlobalAccounts = [
                    ...new Set(aSpaceData.map(item => item.org_name))
                ];

                //  console.log("Unique Space Global Accounts:", aUniqueGlobalAccounts);
                spaceDataModel.setProperty("/uniqueSpaceGA", aUniqueGlobalAccounts);

                if (spaceDataModel) {
                    spaceDataModel.setProperty("/originalSpaceData", aSpaceData);
                }

            } catch (err) {
                console.error("Error:", err);
                sap.m.MessageToast.show("Failed to load space data");
            } finally {
                oView.setBusy(false);
            }
        },

        onPressSpaceGoButton: function () {
            const oSpaceModel = this.getView().getModel("spaceDataModel");
            const originalSpaceData = oSpaceModel.getProperty("/originalSpaceData");
            const sKey = this.byId("uGAccountSpaces").getSelectedKey();
            if (!sKey) {
                MessageToast.show("Please Select Global Account");
                return;
            }
            const aSpaceData = originalSpaceData.filter(item => item.org_name === sKey);


            const totalStartedMemory = aSpaceData
                .filter(item => item.state?.toUpperCase() === "STARTED")
                .reduce((total, item) => total + (item.memory_in_mb || 0), 0);


            const totalMemory = aSpaceData
                .reduce((total, item) => total + (item.memory_in_mb || 0), 0);

            console.log("Total Memory:", totalMemory);
            console.log("Total totalStartedMemory:", totalStartedMemory);

            
           const totalMemoryInGB = (Math.ceil((totalMemory / 1024) * 100) / 100).toFixed(2);

            console.log("totalMemoryInGB : ",totalMemoryInGB);

           // const totalStartedMemoryInGB=totalStartedMemory/1024;
            const totalStartedMemoryInGB = (Math.ceil((totalStartedMemory / 1024) * 100) / 100).toFixed(2);
            console.log("totalMemoryInGB : ",totalStartedMemoryInGB);

            let iStopped = 0;
            let iStarted = 0;
            let iError = 0;

            aSpaceData.forEach(item => {
                const sState = (item.state || "").toUpperCase();

                if (sState === "STOPPED") {
                    iStopped++;
                } else if (sState === "STARTED") {
                    iStarted++;
                } else if (sState === "ERROR") {
                    iError++;
                }
            });

            // console.log("STOPPED :", iStopped);
            // console.log("STARTED :", iStarted);
            // console.log("ERROR   :", iError);

            oSpaceModel.setProperty("/iStarted", iStarted);
            oSpaceModel.setProperty("/iStopped", iStopped);
            oSpaceModel.setProperty("/iError", iError);
            oSpaceModel.setProperty("/iApp", aSpaceData.length);
            oSpaceModel.setProperty("/iMemoryConsume", totalMemoryInGB);
            oSpaceModel.setProperty("/iRunningMemoryConsume", totalStartedMemoryInGB);

            oSpaceModel.setProperty("/spaceData", aSpaceData);

            this.byId("spaceInfoCard").setVisible(true);
            this.byId("spaceTable").setVisible(true);


        },

        onSpaceModelDataUpdated: function () {

            const oTable = this.byId("spaceTable");
            const oBinding = oTable.getBinding("rows");
            if (!oBinding) return;

            const aContexts = oBinding.getContexts(0, oBinding.getLength());
            const oModel = this.getView().getModel("spaceDataModel");

            let prevGA = null;
            let prevSA = null;

            aContexts.forEach((ctx, index) => {

                const path = ctx.getPath();
                const obj = ctx.getObject();

                let displayGA = obj.org_name;
                let displaySA = obj.space_name;

                if (index === 0) {
                    prevGA = obj.org_name;
                    prevSA = obj.space_name;
                } else {

                    if (obj.org_name === prevGA) {
                        displayGA = "";
                    } else {
                        prevGA = obj.org_name;
                        prevSA = null;
                    }

                    if (obj.space_name === prevSA) {
                        displaySA = "";
                    } else {
                        prevSA = obj.space_name;
                    }
                }

                oModel.setProperty(path + "/displayorg_name", displayGA);
                oModel.setProperty(path + "/displayspace_name", displaySA);

            });
        },

        formatStateColor: function (sState) {

            if (!sState) {
                return "None";
            }

            switch (sState.toLowerCase()) {

                case "stopped":
                    return "Error";

                case "started":
                    return "Success";

                case "error":
                    return "Warning";

                default:
                    return "None";
            }
        }
        ,

        _LoadCLMonthData: function (sKey) {
            const oView = this.getView();
            oView.setBusy(true);

            const currentDate = new Date();
            const lastMonthDate = new Date(currentDate);
            lastMonthDate.setMonth(currentDate.getMonth() - 1);

            const toDate = this._formatDateToYYYYMM(currentDate);
            const fromDate = this._formatDateToYYYYMM(lastMonthDate);

            const payload = { fromDate, toDate };


            const oSrvModel = this.getOwnerComponent().getModel();
            const url = oSrvModel.sServiceUrl + "/fetchCost";

            const formatReportYearMonth = (yyyymm) => {
                if (!yyyymm) return "";

                const str = yyyymm.toString();
                const year = str.substring(0, 4);
                const month = str.substring(4, 6);

                const monthNames = [
                    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
                ];

                const monthIndex = parseInt(month, 10) - 1;

                return `${monthNames[monthIndex]}-${year}`;
            };

            fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            })
                .then(res => res.json())
                .then(data => {

                    const aCurrentAndLastData = data.data || data.content || [];

                    aCurrentAndLastData.forEach(item => {
                        item.reportYearMonthFormatted = formatReportYearMonth(item.reportYearMonth);
                    });
                    //   console.log("Fetched Data:", aCurrentAndLastData);

                    const aUniqueGlobalAccounts = [
                        ...new Set(aCurrentAndLastData.map(item => item.globalAccountName))
                    ];


                    aCurrentAndLastData.sort((a, b) => {

                        const gaCompare = (a.globalAccountName || "")
                            .localeCompare(b.globalAccountName || "", undefined, { sensitivity: "base" });
                        if (gaCompare !== 0) return gaCompare;

                        const saCompare = (a.subaccountName || "")
                            .localeCompare(b.subaccountName || "", undefined, { sensitivity: "base" });
                        if (saCompare !== 0) return saCompare;

                        return (a.serviceName || "")
                            .localeCompare(b.serviceName || "", undefined, { sensitivity: "base" });
                    });


                    const costObjModel = this.getView().getModel("costObj");
                    costObjModel.setProperty("/aCurrentAndLastData", aCurrentAndLastData);
                    costObjModel.setProperty("/aUniqueGlobalAccounts", aUniqueGlobalAccounts);

                })
                .catch(err => {
                    console.error("Error:", err);
                })
                .finally(() => {

                    oView.setBusy(false);
                });

        },

        onPressTop10UsageGoButton: function (oEvent) {
            const selectedGloabalAccount = this.byId("uGAccountTop10Usage").getSelectedKey();
            if (!selectedGloabalAccount) {
                MessageToast.show("Please Select Global Account");
                return;
            }
            this._loadTop10Usage(selectedGloabalAccount);

            this.byId("usageTop10Table").setVisible(true);
            this.byId("top10UsageInfoBar").setVisible(true);
        },

        onPressTop10CostGoButton: function (oEvent) {
            const selectedGloabalAccount = this.byId("uGAccountTop10Cost").getSelectedKey();
            if (!selectedGloabalAccount) {
                MessageToast.show("Please Select Global Account");
                return;
            }

            this._loadTop10Cost(selectedGloabalAccount);

            this.byId("top10CostInfoBar").setVisible(true);
            this.byId("costTop10Table").setVisible(true);
        },



        onChartTypeChange: function (oEvent) {

            const sLocalId = oEvent.getSource().getId().split("--").pop();

            const sKey = oEvent.getParameter("selectedItem").getKey();

            if (sLocalId === "usageChartContainerSelection") {
                const oVizFrame = this.byId("usageChart");

                if (oVizFrame) {
                    oVizFrame.setVizType(sKey);
                }
            }
            else if (sLocalId === "usageSubaccountChartContainerSelection") {
                const oVizFrame = this.byId("usageSubaccountPieChart");

                if (oVizFrame) {
                    oVizFrame.setVizType(sKey);
                }
            }
            else if (sLocalId === "monthlyUsageTrendContainerSelection") {
                const oVizFrame = this.byId("monthlyUsageTrendChart");

                if (oVizFrame) {
                    oVizFrame.setVizType(sKey);
                }
            }

            else if (sLocalId === "spaceUsageContainerSelection") {
                const oVizFrame = this.byId("spaceUsagePieChart");

                if (oVizFrame) {
                    oVizFrame.setVizType(sKey);
                }
            }

            else if (sLocalId === "chartContainerSelection") {
                const oVizFrame = this.byId("serviceCostChart");

                if (oVizFrame) {
                    oVizFrame.setVizType(sKey);
                }
            }


            else if (sLocalId === "subaccountChartContainerSelection") {
                const oVizFrame = this.byId("subaccountPieChart");

                if (oVizFrame) {
                    oVizFrame.setVizType(sKey);
                }
            }

            else if (sLocalId === "monthlyTrendContainerSelection") {
                const oVizFrame = this.byId("monthlyTrendChart");

                if (oVizFrame) {
                    oVizFrame.setVizType(sKey);
                }
            }

            else if (sLocalId === "planChartContainerSelection") {
                const oVizFrame = this.byId("planPieChart");

                if (oVizFrame) {
                    oVizFrame.setVizType(sKey);
                }
            }

        }




    });
});