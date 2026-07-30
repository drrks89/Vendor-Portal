sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast",
  "sap/m/MessageBox"
], function (Controller, JSONModel, MessageToast, MessageBox) {
  "use strict";

  return Controller.extend("com.vendorportal.vendorportal.controller.CreateCostSheet", {

    onInit: function () {
            this._setInitialModel();

            var oModel = this.getOwnerComponent().getModel();

            if (oModel && oModel.setUseBatch) {
                oModel.setUseBatch(false);
            }
        },

    _setInitialModel: function () {
      var oVendor =
            this.getOwnerComponent()
                .getModel("selectedVendor")
                .getData();
      const oData = {
        vendorCode : oVendor.VendorCode,
        vendorName : oVendor.VendorName,
        vendorEmail : oVendor.VendorEmail,
        productName: "",
        genericName: "",
        dosageForm: "",
        packSize: "",
        batchSize: "",
        labelClaim: "",
        uom: "",
        yieldPercentage: 0,

        rawMaterials: [],
        packingMaterials: [],

        rmTotal: 0,
        pmTotal: 0,
        ccPc: 0,
        fillingCharges: 0,
        outwardFreight: 0,
        costPerPack: 0,
        marginPercentage: 0,
        marginValue: 0,
        finalCostPerPack: 0,
        giftAmount: 0,

        remarks: "",
        status: "DRAFT"
      };

      this.getView().setModel(new JSONModel(oData), "local");
    },

    onBack: function () {
      this.getOwnerComponent().getRouter().navTo("RouteDashboard");
    },

    onAddRM: function () {
      const oModel = this.getView().getModel("local");
      const aItems = oModel.getProperty("/rawMaterials");

        aItems.push({
            serialNo: aItems.length + 1,
            materialName: "",
            uom: "",
            qty: 0,
            rate: 0,
            amount: 0
        });

      oModel.setProperty("/rawMaterials", aItems);
    },

    onAddPM: function () {
      const oModel = this.getView().getModel("local");
      const aItems = oModel.getProperty("/packingMaterials");

        aItems.push({
            serialNo: aItems.length + 1,
            materialName: "",
            uom: "",
            qty: 0,
            rate: 0,
            amount: 0
        });

      oModel.setProperty("/packingMaterials", aItems);
    },

    onDeleteRM: function (oEvent) {
      const oModel = this.getView().getModel("local");
      const sPath = oEvent.getSource().getBindingContext("local").getPath();
      const iIndex = Number(sPath.split("/").pop());

      const aItems = oModel.getProperty("/rawMaterials");
      aItems.splice(iIndex, 1);

      oModel.setProperty("/rawMaterials", aItems);
      this.onCalculate();
    },

    onDeletePM: function (oEvent) {
      const oModel = this.getView().getModel("local");
      const sPath = oEvent.getSource().getBindingContext("local").getPath();
      const iIndex = Number(sPath.split("/").pop());

      const aItems = oModel.getProperty("/packingMaterials");
      aItems.splice(iIndex, 1);

      oModel.setProperty("/packingMaterials", aItems);
      this.onCalculate();
    },

    onCalculate: function () {
      const oModel = this.getView().getModel("local");
      const oData = oModel.getData();

      let rmTotal = 0;
      let pmTotal = 0;

      oData.rawMaterials.forEach((item) => {
        item.amount = Number(item.qty || 0) * Number(item.rate || 0);
        rmTotal += item.amount;
      });

      oData.packingMaterials.forEach((item) => {
        item.amount = Number(item.qty || 0) * Number(item.rate || 0);
        pmTotal += item.amount;
      });

      const ccPc = Number(oData.ccPc || 0);
      const fillingCharges = Number(oData.fillingCharges || 0);
      const outwardFreight = Number(oData.outwardFreight || 0);
      const marginPercentage = Number(oData.marginPercentage || 0);

      const costPerPack = rmTotal + pmTotal + ccPc + fillingCharges + outwardFreight;
      const marginValue = (costPerPack * marginPercentage) / 100;
      const finalCostPerPack = costPerPack + marginValue;

        oModel.setProperty("/rmTotal", rmTotal.toFixed(2));
        oModel.setProperty("/pmTotal", pmTotal.toFixed(2));
        oModel.setProperty("/costPerPack", costPerPack.toFixed(2));
        oModel.setProperty("/marginValue", marginValue.toFixed(2));
        oModel.setProperty("/finalCostPerPack", finalCostPerPack.toFixed(2));
            },

            onSaveDraft: function () {
            this._saveCostSheet("DRAFT");
    },

    onSubmit: function () {
      this._saveCostSheet("Initial");
    },

    _saveCostSheet: function (sStatus) {
          this.onCalculate();

          var oLocalModel = this.getView().getModel("local");
          var oData = oLocalModel.getData();

          if (!oData.productName) {
              sap.m.MessageBox.error("Please enter Product Name");
              return;
          }

          if (!oData.genericName) {
              sap.m.MessageBox.error("Please enter Generic Name");
              return;
          }
          var oModel = this.getOwnerComponent().getModel();
          var oHeader = {
              VendorCode: oData.vendorCode,
              CsId: Date.now().toString(),
              RequestNo: "REQ" + Date.now(),

              ProductName: oData.productName,
              GenericName: oData.genericName,
              DosageForm: oData.dosageForm,

              PackSize: oData.packSize,
              BatchSize: oData.batchSize,

              LabelClaim: oData.labelClaim,
              YieldPercent: oData.yieldPercentage,

              Uom: oData.uom,

              VendorName: oData.vendorName,
              VendorEmail: oData.vendorEmail,

              RmTotal: oData.rmTotal,
              PmTotal: oData.pmTotal,

              CcPc: oData.ccPc,
              TestCharges: oData.fillingCharges,

              Freight: oData.outwardFreight,

              CostPerPack: oData.costPerPack,

              MarginPerc: oData.marginPercentage,
              MarginValue: oData.marginValue,

              FinalCost: oData.finalCostPerPack,

              VendorRemarks: oData.remarks,

              Status: sStatus
          };

            oModel.create(
              "/ZVENDOR_CS_HDRSet",
              oHeader,
              {
                  success: function (oResponse) {

                      sap.m.MessageToast.show(
                          "Cost Sheet Saved Successfully"
                      );
                      
                      this._saveRMItems(
                          oResponse.CsId,
                          oResponse.VendorCode || oData.vendorCode
                      );
                      // Reset screen
                      setTimeout(function (){
                        this._setInitialModel();
                      }.bind(this), 2000)
                    
                  }.bind(this),
                  error: function () {
                    sap.m.MessageBox.error(
                        "Error while saving header"
                    );
                  }
              }
          );

      },
      _saveRMItems: function (sCsId, sVendorCode) {

            var oModel = this.getOwnerComponent().getModel();

            var aRM = this.getView()
                .getModel("local")
                .getProperty("/rawMaterials");

            aRM.forEach(function (oItem, iIndex) {

                if (!oItem.materialName && !oItem.qty && !oItem.rate) {
                    return;
                }

                var fQty = Number(oItem.qty || 0);
                var fRate = Number(oItem.rate || 0);
                var fAmount = fQty * fRate;

                var oRM = {
                    VendorCode: sVendorCode,
                    CsId: sCsId,
                    LineNo: (iIndex + 1).toString().padStart(5, "0"),
                    ItemCode: "RM" + (iIndex + 1),

                    RawMaterial: oItem.materialName || "",
                    Uom: oItem.uom || "",

                    Qty: String(fQty),

                    // Important: send decimal as string
                    Rate: fRate.toFixed(2),
                    Amount: fAmount.toFixed(2),

                    Waers: "INR",
                    Comments: ""
                };

                console.log("RM Payload", oRM);

                oModel.create("/ZVENDOR_CS_RMSet", oRM, {
                    success: function () {
                        // sap.m.MessageToast.show("RM Saved");
                    },
                    error: function (oError) {
                        sap.m.MessageBox.error("RM Save Failed");
                    }
                });

            });

            this._savePMItems(
              sCsId,
              sVendorCode
            );
        },
      _savePMItems: function (sCsId, sVendorCode) {

            var oModel = this.getOwnerComponent().getModel();

            var aPM = this.getView()
                .getModel("local")
                .getProperty("/packingMaterials");

            aPM.forEach(function (oItem, iIndex) {

                // Skip completely empty row
                if (!oItem.materialName && !oItem.qty && !oItem.rate) {
                    return;
                }

                var fQty = Number(oItem.qty || 0);
                var fRate = Number(oItem.rate || 0);
                var fAmount = fQty * fRate;

                var oPM = {
                    VendorCode: sVendorCode,
                    CsId: sCsId,
                    LineNo: (iIndex + 1).toString().padStart(5, "0"),
                    ItemCode: "PM" + (iIndex + 1),

                    PackMaterial: oItem.materialName || "",
                    Uom: oItem.uom || "",

                    Qty: String(fQty),

                    // Important: send decimal as string
                    Rate: fRate.toFixed(2),
                    Amount: fAmount.toFixed(2),

                    Waers: "INR",
                    Comments: ""
                };

                console.log("PM Payload", oPM);

                oModel.create("/ZVENDOR_CS_PMSet", oPM, {
                    success: function () {
                        // sap.m.MessageToast.show("PM Saved");
                    },
                    error: function (oError) {
                        console.log("PM Error", oError);
                        sap.m.MessageBox.error("PM Save Failed");
                    }
                });

            });
        }



  });
});