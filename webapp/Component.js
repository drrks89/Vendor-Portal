sap.ui.define([
    "sap/ui/core/UIComponent",
    "com/vendorportal/vendorportal/model/models"
], (UIComponent, models) => {
    "use strict";

    return UIComponent.extend("com.vendorportal.vendorportal.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init: function () {

            UIComponent.prototype.init.apply(this, arguments);

            var oVendorModel = new sap.ui.model.json.JSONModel({
                VendorCode: "",
                VendorName: "",
                VendorEmail: ""
            });

            this.setModel(oVendorModel, "selectedVendor");

            this.getRouter().initialize();

        }
    });
});