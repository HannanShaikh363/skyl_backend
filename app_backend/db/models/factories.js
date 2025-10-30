module.exports = (sequelize, DataTypes) => {
    const factories = sequelize.define('factories', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        country_code: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        experience: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        minimum_qty: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        estimate_shipping_time: {
            type: DataTypes.STRING(50),
            allowNull: true
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
    }, {
        underscored: true,
        timestamps: true,
    });

    factories.associate = (models) => {
        // one factory has multiple users
        factories.belongsToMany(models.users, {
            through: models.factoryAdmins,
            foreignKey: "factory_id",
            as: "users"
        });
        factories.hasMany(models.printingMethods, {
            foreignKey: "factory_id",
            as: "printing_methods"
        });
        factories.hasMany(models.fabricTypes, {
            foreignKey: "factory_id",
            as: "fabric_types"
        });
        factories.hasMany(models.products, {
            foreignKey: "factory_id",
            as: "products"
        });
        factories.hasMany(models.orderFeedbacks, {
            foreignKey: "factory_id",
            as: "orderFeedback"
        });
        factories.hasMany(models.colors, {
            foreignKey: "factory_id",
            as: "colors"
        });
        factories.hasMany(models.categories, {
            foreignKey: "factory_id",
            as: "category"
        });
        factories.belongsToMany(models.collections, {
            through: models.factoryCollections,
            foreignKey: "factory_id",
            otherKey: "collection_id",
            as: "collections"
        });
        factories.hasMany(models.factoryAdmins, {
            foreignKey: "factory_id",
            as: "factoryAdmins"
        });
        factories.hasMany(models.chatWithFactory, {
            foreignKey: "factory_id",
            as: "chats",
        });
        factories.hasMany(models.weights, { foreignKey: "factory_id", as: "weights" });


        // factories.hasMany(models.orders, { foreignKey: "factory_id", as: "orders" });

    };


    return factories;
};