sap.ui.define([
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/mvc/Controller"
], function (JSONModel, Controller) {
    "use strict";

    return Controller.extend("btplense.controller.DetailPage", {

        onInit: function () {
            const oRouter = this.getOwnerComponent().getRouter();
            oRouter.getRoute("UsageDetail").attachMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function () {

            // this.getView().setModel(
            //     this.getOwnerComponent().getModel("usage"),
            //     "usage"
            // );

            // const oMdel=this.getView().getModel("usage");
            // console.log("Model in Second Page : ",oMdel);
            // const usage=oMdel.getProperty("/UsageData");
            // console.log("Usage Data in second page:",usage);

            const oModel = this.getOwnerComponent().getModel("usage");

            if (!oModel) {
                console.error("usage model not found");
                return;
            }

            this.getView().setModel(oModel, "usageModel");

            console.log("Model in Second Page:", oModel);

            const usage = oModel.getData();
            console.log("Usage Data in second page:", usage);

            this.getUsageBindData();

        },

        getUsageBindData: function () {
            const oMod = this.getView().getModel("usageModel");
            const usg = oMod.getData();
            console.log("usg Data : ", usg);

            const aRawData = this.getView()
                .getModel("usageModel")
                .getProperty("/nodes");

            const aAggregatedData = this._prepareMonthlyUsage(aRawData);

            this.getView()
                .getModel("usageModel")
                .setProperty("/aChartNodes", aAggregatedData);
        },

        _prepareMonthlyUsage: function (aData) {
            const oMap = {};

            aData.forEach(item => {
                const sMonth = item.reportYearMonth; // e.g. 2024-01

                if (!oMap[sMonth]) {
                    oMap[sMonth] = {
                        reportYearMonth: sMonth,
                        usage: 0
                    };
                }

                oMap[sMonth].usage += Number(item.usage);
            });

            return Object.values(oMap);
        },
        onUsageSelect: function (oEvent) {
    const aData = oEvent.getParameter("data");

    if (!aData || !aData.length) {
        return;
    }

    const oPoint = aData[0].data;

    const sMonth = oPoint.Month;
    const fUsage = oPoint.Usage;

    sap.m.MessageToast.show(
        `Month: ${sMonth}\nTotal Usage: ${fUsage}`
    );
}


    });
});
