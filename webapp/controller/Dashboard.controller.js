sap.ui.define([
    "sap/ui/core/mvc/Controller",
     "sap/ui/model/json/JSONModel",
     "sap/m/MessageToast"
], (Controller, JSONModel, MessageToast) => {
    "use strict";

    return Controller.extend("com.vendorportal.vendorportal.controller.Dashboard", {
        onInit: function () {

            this._loadVendors();

            this.getView().setModel(
                new JSONModel({
                    Pending: 0,
                    Approved: 0,
                    Reconsidered: 0,
                    InProcess: 0
                }),
                "count"
            );

            this.getOwnerComponent()
                .getRouter()
                .getRoute("RouteDashboard")
                .attachPatternMatched(
                    this._onRouteMatched,
                    this
                );

        },
        _onRouteMatched: function () {

            var oVendor =
                this.getOwnerComponent()
                    .getModel("selectedVendor")
                    .getData();

            if (oVendor && oVendor.VendorCode) {

                this._loadDashboardCounts();

            }

        },

        _loadVendors: function () {
            var oModel = this.getOwnerComponent().getModel();
            console.log("Loading Vendors...");

            oModel.read("/ZVENDOR_MASTERSet", {

                success: function (oData) {
                    console.log("Vendor Data", oData);
                    this.getView().setModel(
                        new sap.ui.model.json.JSONModel({
                            Vendors: oData.results
                        }),
                        "vendor"
                    );

                }.bind(this),

                error: function () {
                    console.log("Vendor Error", oError);
                    sap.m.MessageToast.show("Vendor load failed");
                }

            });

        },
        onVendorSelect: function (oEvent) {

            var oVendor = oEvent.getSource()
                .getSelectedItem()
                .getBindingContext("vendor")
                .getObject();

            this.getOwnerComponent()
                .getModel("selectedVendor")
                .setData(oVendor);

            MessageToast.show(
                "Vendor Selected : " +
                oVendor.VendorName
            );

            this._loadDashboardCounts();

        },
        _loadDashboardCounts: function () {

            var oVendor =
                this.getOwnerComponent()
                    .getModel("selectedVendor")
                    .getData();

            var sVendorCode =
                oVendor.VendorCode;

            if (!sVendorCode) {
                return;
            }

            var oModel =
                this.getOwnerComponent().getModel();

            oModel.read("/ZVENDOR_CS_HDRSet", {

                filters: [
                    new sap.ui.model.Filter(
                        "VendorCode",
                        sap.ui.model.FilterOperator.EQ,
                        sVendorCode
                    )
                ],

                success: function (oData) {

                    var iPending = 0;
                    var iApproved = 0;
                    var iReconsidered = 0;
                    var iInProcess = 0;

                    oData.results.forEach(function (oItem) {

                        switch (oItem.Status) {

                        case "Initial":
                            iPending++;
                            break;

                        case "APPROVED":
                            iApproved++;
                            break;

                        case "RECONSIDERED":
                            iReconsidered++;
                            break;

                        case "INPROCESS":
                            iInProcess++;
                            break;

                        }

                    });

                    var oCountModel =
                        new JSONModel({

                            Pending: iPending,
                            Approved: iApproved,
                            Reconsidered: iReconsidered,
                            InProcess: iInProcess

                        });

                    this.getView()
                        .setModel(
                            oCountModel,
                            "count"
                        );

                }.bind(this)

            });

        },
        onCreateCostSheet: function () { 
            this.getOwnerComponent().getRouter().navTo("RouteCreateCostSheet");
        },
        onPendingCostSheets: function () { 
            this.getOwnerComponent().getRouter().navTo("RoutePendingCostSheets");
        }
    });
});