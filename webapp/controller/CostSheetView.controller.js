sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (Controller, JSONModel, Filter, FilterOperator, MessageToast, MessageBox) {
    "use strict";

    return Controller.extend("com.vendorportal.vendorportal.controller.CostSheetView", {

        onInit: function () {
            this.getView().setModel(new JSONModel({
                editable: false
            }), "ui");

            this.getView().setModel(new JSONModel({}), "detail");
            this.getView().setModel(new JSONModel({ RMItems: [] }), "rm");
            this.getView().setModel(new JSONModel({ PMItems: [] }), "pm");

            this.getOwnerComponent()
                .getRouter()
                .getRoute("RouteCostSheetView")
                .attachPatternMatched(this._onRouteMatched, this);
        },

        _onRouteMatched: function (oEvent) {
            var oArgs = oEvent.getParameter("arguments");

            var sVendorCode = oArgs.VendorCode;
            var sCsId = oArgs.CsId;

            this._sVendorCode = sVendorCode;
            this._sCsId = sCsId;

            this._loadHeader(sVendorCode, sCsId);
            this._loadRM(sVendorCode, sCsId);
            this._loadPM(sVendorCode, sCsId);

        },

        _loadHeader: function (sVendorCode,sCsId) {
            var oModel = this.getOwnerComponent().getModel();

            oModel.read("/ZVENDOR_CS_HDRSet", {
                filters: [
                    new Filter("VendorCode", FilterOperator.EQ, sVendorCode),
                    new Filter("CsId", FilterOperator.EQ, sCsId)
                ],
                success: function (oData) {

                    if (oData.results && oData.results.length > 0) {
                        this.getView()
                            .getModel("detail")
                            .setData(oData.results[0]);
                    } else {
                        MessageBox.error("No header data found");
                    }

                }.bind(this),

                error: function () {
                    MessageBox.error("Failed to load Cost Sheet header");
                }
            });
        },

        _loadRM: function (sVendorCode, sCsId) {
            var oModel = this.getOwnerComponent().getModel();

            oModel.read("/ZVENDOR_CS_RMSet", {
                filters: [
                    new Filter("VendorCode", FilterOperator.EQ, sVendorCode),
                    new Filter("CsId", FilterOperator.EQ, sCsId)
                ],
                success: function (oData) {

                    oData.results.sort(function (a, b) {
                        return a.LineNo.localeCompare(b.LineNo);
                    });

                    this.getView().getModel("rm").setData({
                        RMItems: oData.results
                    });

                    this.onCalculate();

                }.bind(this),

                error: function () {
                    MessageBox.error("Failed to load RM details");
                }
            });
        },

        _loadPM: function (sVendorCode, sCsId) {
            var oModel = this.getOwnerComponent().getModel();

            oModel.read("/ZVENDOR_CS_PMSet", {
                filters: [
                    new Filter("VendorCode", FilterOperator.EQ, sVendorCode),
                    new Filter("CsId", FilterOperator.EQ, sCsId)
                ],
                success: function (oData) {

                    oData.results.sort(function (a, b) {
                        return a.LineNo.localeCompare(b.LineNo);
                    });

                    this.getView().getModel("pm").setData({
                        PMItems: oData.results
                    });

                    this.onCalculate();

                }.bind(this),
                error: function () {
                    MessageBox.error("Failed to load PM details");
                }
            });
        },

        onBack: function () {
            this.getOwnerComponent()
                .getRouter()
                .navTo("RoutePendingCostSheets");
        },

        onEdit: function () {
            this.getView().getModel("ui").setProperty("/editable", true);
        },

        onCancelEdit: function () {
            this.getView().getModel("ui").setProperty("/editable", false);

            if (this._sVendorCode && this._sCsId) {
                this._loadHeader(this._sVendorCode, this._sCsId);
                this._loadRM(this._sVendorCode, this._sCsId);
                this._loadPM(this._sVendorCode, this._sCsId);
            }

            MessageToast.show("Edit cancelled");
        },

        onCalculate: function () {
            var oDetailModel = this.getView().getModel("detail");
            var oRMModel = this.getView().getModel("rm");
            var oPMModel = this.getView().getModel("pm");

            var oHeader = oDetailModel.getData();
            var aRM = oRMModel.getProperty("/RMItems") || [];
            var aPM = oPMModel.getProperty("/PMItems") || [];

            var rmTotal = 0;
            var pmTotal = 0;

            aRM.forEach(function (item) {
                var qty = Number(item.Qty || 0);
                var rate = Number(item.Rate || 0);
                var amount = qty * rate;

                item.Amount = amount.toFixed(2);
                rmTotal += amount;
            });

            aPM.forEach(function (item) {
                var qty = Number(item.Qty || 0);
                var rate = Number(item.Rate || 0);
                var amount = qty * rate;

                item.Amount = amount.toFixed(2);
                pmTotal += amount;
            });

            var ccPc = Number(oHeader.CcPc || 0);
            var testingCharges = Number(oHeader.TestCharges || 0);
            var freight = Number(oHeader.Freight || 0);
            var gift = Number(oHeader.Gift || 0);
            var marginPercentage = Number(oHeader.MarginPerc || 0);

            var costPerPack =
                rmTotal +
                pmTotal +
                ccPc +
                testingCharges +
                freight +
                gift;

            var marginValue = (costPerPack * marginPercentage) / 100;
            var finalCost = costPerPack + marginValue;

            oHeader.RmTotal = rmTotal.toFixed(2);
            oHeader.PmTotal = pmTotal.toFixed(2);
            oHeader.CostPerPack = costPerPack.toFixed(2);
            oHeader.MarginValue = marginValue.toFixed(2);
            oHeader.FinalCost = finalCost.toFixed(2);

            oDetailModel.setData(oHeader);
            oRMModel.refresh(true);
            oPMModel.refresh(true);
        },

        onSubmit: function () {

            this.onCalculate();

            var oModel = this.getOwnerComponent().getModel();
            var oHeader = this.getView().getModel("detail").getData();

            if (!oHeader.CsId) {
                MessageBox.error("CS ID not found");
                return;
            }

            var oPayload = {
                Mandt: "900",
                VendorCode: oHeader.VendorCode,
                CsId: oHeader.CsId,
                RequestNo: oHeader.RequestNo,

                ProductName: oHeader.ProductName,
                GenericName: oHeader.GenericName,
                DosageForm: oHeader.DosageForm,

                PackSize: oHeader.PackSize,
                BatchSize: oHeader.BatchSize,

                LabelClaim: oHeader.LabelClaim,
                YieldPercent: oHeader.YieldPercent,

                Uom: oHeader.Uom,

                VendorName: oHeader.VendorName,
                VendorEmail: oHeader.VendorEmail,

                RmTotal: Number(oHeader.RmTotal || 0).toFixed(2),
                PmTotal: Number(oHeader.PmTotal || 0).toFixed(2),

                CcPc: Number(oHeader.CcPc || 0).toFixed(2),
                TestCharges: Number(oHeader.TestCharges || 0).toFixed(2),

                Freight: Number(oHeader.Freight || 0).toFixed(2),
                Gift: Number(oHeader.Gift || 0).toFixed(2),

                CostPerPack: Number(oHeader.CostPerPack || 0).toFixed(2),

                MarginPerc: Number(oHeader.MarginPerc || 0).toFixed(2),
                MarginValue: Number(oHeader.MarginValue || 0).toFixed(2),

                FinalCost: Number(oHeader.FinalCost || 0).toFixed(2),

                VendorRemarks: oHeader.VendorRemarks || "",

                Status: "Initial"
            };

            /*
            If CsId is the only key, this is correct.
            If Mandt is also key in SEGW, see note below.
            */
            var sHeaderPath = oModel.createKey("/ZVENDOR_CS_HDRSet", {
                Mandt: "900",
                VendorCode: oHeader.VendorCode,
                CsId: oHeader.CsId
            });

            sap.m.MessageToast.show("Updating header...");

            oModel.update(sHeaderPath, oPayload, {
                success: function () {

                    this._updateRMItems();
                    this._updatePMItems();

                    this.getView()
                        .getModel("ui")
                        .setProperty("/editable", false);

                    MessageToast.show("Cost Sheet resubmitted successfully");

                }.bind(this),

                error: function (oError) {

                    console.log("Header update error", oError);

                    var sMsg = "Header update failed";

                    try {
                        sMsg = JSON.parse(oError.responseText).error.message.value;
                    } catch (e) {
                        // keep default message
                    }

                    MessageBox.error(sMsg);
                }
            });
        },

        _updateRMItems: function () {

            var oModel = this.getOwnerComponent().getModel();

            var aRM = this.getView()
                .getModel("rm")
                .getProperty("/RMItems") || [];

            aRM.forEach(function (item) {

                var sPath = oModel.createKey("/ZVENDOR_CS_RMSet", {
                    Mandt: "900", 
                    VendorCode: item.VendorCode,    
                    CsId: item.CsId,
                    LineNo: item.LineNo
                });

                var oPayload = {
                    Mandt: "900",
                    VendorCode: item.VendorCode,
                    CsId: item.CsId,
                    LineNo: item.LineNo,

                    ItemCode: item.ItemCode,
                    RawMaterial: item.RawMaterial,
                    Uom: item.Uom,

                    Qty: String(item.Qty || 0),

                    Rate: Number(item.Rate || 0).toFixed(4),

                    Amount: Number(item.Amount || 0).toFixed(3),

                    Waers: item.Waers || "INR",

                    Comments: item.Comments || ""
                };

                console.log("RM Path", sPath);
                console.log("RM Payload", oPayload);

                oModel.update(sPath, oPayload, {
                    success: function () {
                        console.log("RM Updated");
                    },
                    error: function (oError) {
                        console.log("RM Update Error", oError);
                    }
                });

            });

        },

        _updatePMItems: function () {

            var oModel = this.getOwnerComponent().getModel();

            var aPM = this.getView()
                .getModel("pm")
                .getProperty("/PMItems") || [];

            aPM.forEach(function (item) {

                var sPath = oModel.createKey("/ZVENDOR_CS_PMSet", {
                    Mandt: "900", 
                    VendorCode: item.VendorCode,     
                    CsId: item.CsId,
                    LineNo: item.LineNo
                });

                var oPayload = {
                    Mandt: "900",
                    VendorCode: item.VendorCode,
                    CsId: item.CsId,
                    LineNo: item.LineNo,

                    ItemCode: item.ItemCode,
                    PackMaterial: item.PackMaterial,
                    Uom: item.Uom,

                    Qty: String(item.Qty || 0),

                    Rate: Number(item.Rate || 0).toFixed(4),

                    Amount: Number(item.Amount || 0).toFixed(3),

                    Waers: item.Waers || "INR",

                    Comments: item.Comments || ""
                };

                console.log("PM Path", sPath);
                console.log("PM Payload", oPayload);

                oModel.update(sPath, oPayload, {
                    success: function () {
                        console.log("PM Updated");
                    },
                    error: function (oError) {
                        console.log("PM Update Error", oError);
                    }
                });

            });

        },
    })
});