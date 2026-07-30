sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast"
], function (Controller, JSONModel, MessageToast) {
    "use strict";

    return Controller.extend("com.vendorportal.vendorportal.controller.PendingCostSheets", {

        onInit: function () {

            this.getOwnerComponent()
                .getRouter()
                .getRoute("RoutePendingCostSheets")
                .attachPatternMatched(this._onRouteMatched, this);

        },

        _onRouteMatched: function () {
            this._loadCostSheets();
        },

        _loadCostSheets: function () {

            var oModel = this.getOwnerComponent().getModel();

            var sVendorCode =
                this.getOwnerComponent()
                    .getModel("selectedVendor")
                    .getProperty("/VendorCode");

            // var sVendorCode = oVendor.VendorCode;

            oModel.read("/ZVENDOR_CS_HDRSet", {
                filters: [
                    new sap.ui.model.Filter(
                        "VendorCode",
                        sap.ui.model.FilterOperator.EQ,
                        sVendorCode
                    )
                ],
                success: function (oData) {

                    var oJsonModel = new JSONModel({
                        CostSheets: oData.results
                    });

                    this.getView().setModel(
                        oJsonModel,
                        "local"
                    );

                }.bind(this),

                error: function () {
                    MessageToast.show("Error loading Cost Sheets");
                }
            });

        },

        onBack: function () {
            this.getOwnerComponent()
                .getRouter()
                .navTo("RouteDashboard");
        },

        onViewCostSheet: function (oEvent) {
            var oObj = oEvent.getSource()
                .getBindingContext("local")
                .getObject();

            if (!oObj || !oObj.CsId || !oObj.VendorCode) {
                MessageToast.show("CS ID not found");
                return;
            }

            this.getOwnerComponent()
                .getRouter()
                .navTo("RouteCostSheetView", {
                    VendorCode: oObj.VendorCode,
                    CsId: oObj.CsId
                });
        }

    });
});