module.exports = (sequelize, DataTypes) => {
    const productDetails = sequelize.define('product_details', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        product_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            reference: {
                model: 'products',
                key: 'id'
            }
        },
        color_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            reference: {
                model: 'colors',
                key: 'id'
            }
        },
        size_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            reference: {
                model: 'sizes',
                key: 'id'
            }
        },
        weight_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            reference: {
                model: 'weights',
                key: 'id'
            }
        },
        fabric_type_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            reference: {
                model: 'fabricTypes',
                key: 'id'
            }
        },
        printing_method_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            reference: {
                model: 'printingMethods',
                key: 'id'
            }
        },
    }, {
        underscored: true,
        timestamps: true,
    }
    );
    productDetails.associate = (models) => {
        productDetails.belongsTo(models.products, { forignKey: "product_id", as: "product" });
        productDetails.belongsTo(models.sizes, { forignKey: "size_id", as: "size" });
        productDetails.belongsTo(models.fabricTypes, { foreignKey: "fabric_type_id", as: "fabricType" }); // 👈 alias avoids collision
        productDetails.belongsTo(models.colors, { forignKey: "color_id", as: "color" });
        productDetails.belongsTo(models.weights, { forignKey: "weight_id", as: "weight" });
        productDetails.belongsTo(models.printingMethods, { foreignKey: "printing_method_id", as: "printingMethod" }); // 👈 alias avoids collision

        // productDetails.hasMany(models.orderProducts, { foreignKey: "product_detail_id", as: "orderProducts"});

    };
    return productDetails;
};